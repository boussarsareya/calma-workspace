package calmaworkBE.service.impl;

import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dto.ApiError.FieldError;
import calmaworkBE.dto.CreneauOccupe;
import calmaworkBE.dto.PlanningRequest;
import calmaworkBE.dto.PlanningResponse;
import calmaworkBE.dto.RechercheDisponibiliteRequest;
import calmaworkBE.dto.RegleReservationResponse;
import calmaworkBE.dto.SalleDetailResponse;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.enums.TypeSalle;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.exception.ResourceNotFoundException;
import calmaworkBE.mapper.SalleMapper;
import calmaworkBE.service.interfaces.RegleReservationService;
import calmaworkBE.service.impl.DisponibiliteCalculator.Intervalle;
import calmaworkBE.service.impl.DisponibiliteCalculator.PlanningJour;
import calmaworkBE.service.interfaces.SalleConsultationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SalleConsultationServiceImpl implements SalleConsultationService {

    private static final Sort PAR_NOM = Sort.by("nom", "id");
    /** STRICT : refuse les dates inexistantes (2026-02-30) au lieu de les corriger silencieusement. */
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("uuuu-MM-dd").withResolverStyle(ResolverStyle.STRICT);
    private static final DateTimeFormatter HH_MM = DateTimeFormatter.ofPattern("HH:mm");

    private final SalleRepository salleRepository;
    private final ReservationRepository reservationRepository;
    private final RegleReservationService regleReservationService;
    private final SalleMapper salleMapper;
    /** Horloge UTC de AppConfig : convertie dans le fuseau du serveur, celui des créneaux de réservation. */
    private final Clock clock;

    @Override
    @Transactional(readOnly = true)
    public List<SalleResponse> listSallesActives() {
        return salleRepository.findAllByActifTrue(PAR_NOM).stream()
                .map(salleMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public SalleDetailResponse getSalleActive(Long id) {
        // Même message qu'une salle inexistante : on ne révèle pas l'existence d'une salle désactivée
        Salle salle = salleRepository.findWithEquipementsByIdAndActifTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Salle introuvable"));
        SalleResponse s = salleMapper.toResponse(salle);
        return new SalleDetailResponse(s.id(), s.nom(), s.capacite(), s.type(), s.typeLibelle(), s.equipements(),
                regleReservationService.getRegle(salle.getType()));
    }

    /**
     * Requêtes : salles actives avec équipements (1), règles (1 pour la liste + 1 par type présent, 4 au plus),
     * créneaux occupés de toutes les salles candidates (1). Aucune requête par salle.
     */
    @Override
    @Transactional(readOnly = true)
    public List<SalleResponse> rechercherDisponibles(RechercheDisponibiliteRequest criteres) {
        Creneau creneau = valider(criteres);
        int nombrePersonnes = Integer.parseInt(criteres.nombrePersonnes());

        // 1. Salles actives de capacité suffisante
        List<Salle> candidates = salleRepository.findAllByActifTrue(PAR_NOM).stream()
                .filter(s -> s.getCapacite() >= nombrePersonnes)
                .toList();

        // 2. Règles du type (horaires, durée maximale) : vérifiées une fois par type, pas par salle
        Map<TypeSalle, Boolean> conformeParType = new EnumMap<>(TypeSalle.class);
        candidates = candidates.stream()
                .filter(s -> conformeParType.computeIfAbsent(s.getType(),
                        t -> regleReservationService.verifierConformiteRegles(t, creneau.debut(), creneau.fin()).conforme()))
                .toList();
        if (candidates.isEmpty()) {
            return List.of();
        }

        // 3. Chevauchements, temps de battement du type compris : une seule requête sur la plage élargie
        Map<TypeSalle, Integer> battementParType = new EnumMap<>(TypeSalle.class);
        for (RegleReservationResponse regle : regleReservationService.listRegles()) {
            battementParType.put(regle.typeSalle(), regle.tempsBattementMinutes());
        }
        int battementMax = candidates.stream().mapToInt(s -> battementParType.getOrDefault(s.getType(), 0)).max().orElse(0);
        Map<Long, List<CreneauOccupe>> occupesParSalle = reservationRepository.findCreneauxOccupes(
                        candidates.stream().map(Salle::getId).toList(),
                        creneau.debut().minusMinutes(battementMax),
                        creneau.fin().plusMinutes(battementMax))
                .stream()
                .collect(Collectors.groupingBy(CreneauOccupe::salleId));

        return candidates.stream()
                .filter(s -> occupesParSalle.getOrDefault(s.getId(), List.of()).stream()
                        .noneMatch(o -> DisponibiliteCalculator.chevauche(o.debut(), o.fin(), creneau.debut(), creneau.fin(),
                                battementParType.getOrDefault(s.getType(), 0))))
                .map(salleMapper::toResponse)
                .toList();
    }

    /**
     * Mêmes requêtes que la recherche : salles actives avec équipements (1), règles (1), réservations de toutes les
     * salles affichées sur la journée élargie du battement maximal (1). Calcul des plages par DisponibiliteCalculator.
     */
    @Override
    @Transactional(readOnly = true)
    public PlanningResponse planning(PlanningRequest criteres) {
        List<FieldError> errors = new ArrayList<>();
        LocalDateTime maintenant = maintenant();
        LocalDate date = validerDate(criteres.date(), maintenant, errors);
        TypeSalle type = null;
        if (criteres.type() != null && !criteres.type().isBlank()) {
            try {
                type = TypeSalle.valueOf(criteres.type());
            } catch (IllegalArgumentException ex) {
                errors.add(new FieldError("type", "Type de salle inconnu"));
            }
        }
        if (!errors.isEmpty()) {
            throw new BusinessValidationException(errors);
        }
        int nombrePersonnes = criteres.nombrePersonnes() == null || criteres.nombrePersonnes().isBlank()
                ? 1 : Integer.parseInt(criteres.nombrePersonnes());

        TypeSalle typeFiltre = type;
        List<Salle> salles = salleRepository.findAllByActifTrue(PAR_NOM).stream()
                .filter(s -> s.getCapacite() >= nombrePersonnes)
                .filter(s -> typeFiltre == null || s.getType() == typeFiltre)
                .toList();

        Map<TypeSalle, RegleReservationResponse> regles = new EnumMap<>(TypeSalle.class);
        regleReservationService.listRegles().forEach(r -> regles.put(r.typeSalle(), r));
        List<RegleReservationResponse> reglesAffichees = salles.isEmpty() ? List.copyOf(regles.values())
                : salles.stream().map(s -> regles.get(s.getType())).distinct().toList();
        PlanningResponse.Plage plageAffichage = new PlanningResponse.Plage(
                reglesAffichees.stream().map(RegleReservationResponse::heureOuverture).min(String::compareTo).orElseThrow(),
                reglesAffichees.stream().map(RegleReservationResponse::heureFermeture).max(String::compareTo).orElseThrow());
        if (salles.isEmpty()) {
            return new PlanningResponse(date.toString(), plageAffichage, List.of());
        }

        LocalDateTime debutJour = date.atStartOfDay();
        int battementMax = salles.stream().mapToInt(s -> regles.get(s.getType()).tempsBattementMinutes()).max().orElse(0);
        Map<Long, List<CreneauOccupe>> occupesParSalle = reservationRepository.findCreneauxOccupes(
                        salles.stream().map(Salle::getId).toList(),
                        debutJour.minusMinutes(battementMax),
                        debutJour.plusDays(1).plusMinutes(battementMax))
                .stream()
                .collect(Collectors.groupingBy(CreneauOccupe::salleId));

        Integer pasAvant = date.equals(maintenant.toLocalDate())
                ? DisponibiliteCalculator.arrondirAuQuartSuperieur(minutesDepuis(debutJour, maintenant)) : null;

        List<PlanningResponse.SallePlanning> plannings = salles.stream().map(salle -> {
            RegleReservationResponse regle = regles.get(salle.getType());
            List<Intervalle> reservations = occupesParSalle.getOrDefault(salle.getId(), List.of()).stream()
                    .map(o -> new Intervalle(minutesDepuis(debutJour, o.debut()), minutesDepuis(debutJour, o.fin())))
                    .toList();
            PlanningJour jour = DisponibiliteCalculator.planifier(minutes(regle.heureOuverture()),
                    minutes(regle.heureFermeture()), regle.tempsBattementMinutes(), reservations, pasAvant);
            SalleResponse s = salleMapper.toResponse(salle);
            return new PlanningResponse.SallePlanning(s.id(), s.nom(), s.capacite(), s.type(), s.typeLibelle(),
                    s.equipements(), regle, plages(jour.occupations()), plages(jour.blocagesBattement()),
                    plages(jour.creneauxLibres()));
        }).toList();
        return new PlanningResponse(date.toString(), plageAffichage, plannings);
    }

    /** Cohérence des critères (le format est déjà vérifié par Bean Validation) ; toutes les erreurs d'un coup. */
    private Creneau valider(RechercheDisponibiliteRequest criteres) {
        List<FieldError> errors = new ArrayList<>();
        LocalDateTime maintenant = maintenant();
        LocalDate date = validerDate(criteres.date(), maintenant, errors);
        LocalTime debut = LocalTime.parse(criteres.heureDebut(), HH_MM);
        LocalTime fin = LocalTime.parse(criteres.heureFin(), HH_MM);
        if (!fin.isAfter(debut)) {
            errors.add(new FieldError("heureFin", "L'heure de fin doit être postérieure à l'heure de début"));
        }
        if (date != null && date.equals(maintenant.toLocalDate()) && !debut.isAfter(maintenant.toLocalTime())) {
            errors.add(new FieldError("heureDebut", "Ce créneau a déjà commencé : choisissez une heure de début à venir"));
        }
        if (!errors.isEmpty()) {
            throw new BusinessValidationException(errors);
        }
        return new Creneau(date.atTime(debut), date.atTime(fin));
    }

    /** Date réelle et non passée ; null (avec l'erreur ajoutée) sinon. */
    private static LocalDate validerDate(String texte, LocalDateTime maintenant, List<FieldError> errors) {
        try {
            LocalDate date = LocalDate.parse(texte, DATE);
            if (date.isBefore(maintenant.toLocalDate())) {
                errors.add(new FieldError("date", "La date ne peut pas être dans le passé"));
                return null;
            }
            return date;
        } catch (DateTimeParseException ex) {
            errors.add(new FieldError("date", "Cette date n'existe pas"));
            return null;
        }
    }

    private LocalDateTime maintenant() {
        return LocalDateTime.now(clock.withZone(ZoneId.systemDefault()));
    }

    private static int minutesDepuis(LocalDateTime debutJour, LocalDateTime instant) {
        return (int) Duration.between(debutJour, instant).toMinutes();
    }

    private static int minutes(String hhmm) {
        LocalTime t = LocalTime.parse(hhmm, HH_MM);
        return t.getHour() * 60 + t.getMinute();
    }

    private static String hhmm(int minutes) {
        return "%02d:%02d".formatted(minutes / 60, minutes % 60);
    }

    private static List<PlanningResponse.Plage> plages(List<Intervalle> intervalles) {
        return intervalles.stream().map(i -> new PlanningResponse.Plage(hhmm(i.debut()), hhmm(i.fin()))).toList();
    }

    /** Créneau demandé, sur une seule journée. */
    record Creneau(LocalDateTime debut, LocalDateTime fin) {
    }
}
