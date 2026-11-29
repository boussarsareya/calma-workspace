package calmaworkBE.service.impl;

import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dto.ApiError.FieldError;
import calmaworkBE.dto.CreneauOccupe;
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
import calmaworkBE.service.interfaces.SalleConsultationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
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
                        .noneMatch(o -> chevauche(o, creneau, battementParType.getOrDefault(s.getType(), 0))))
                .map(salleMapper::toResponse)
                .toList();
    }

    /**
     * Conflit si la réservation existante, élargie du battement de chaque côté, recoupe le créneau demandé.
     * Bornes strictes : finir exactement à « début demandé - battement » (ou commencer à « fin + battement ») est permis.
     */
    static boolean chevauche(CreneauOccupe existant, Creneau demande, int battementMinutes) {
        return existant.debut().isBefore(demande.fin().plusMinutes(battementMinutes))
                && existant.fin().plusMinutes(battementMinutes).isAfter(demande.debut());
    }

    /** Cohérence des critères (le format est déjà vérifié par Bean Validation) ; toutes les erreurs d'un coup. */
    private Creneau valider(RechercheDisponibiliteRequest criteres) {
        List<FieldError> errors = new ArrayList<>();
        LocalDate date = null;
        try {
            date = LocalDate.parse(criteres.date(), DATE);
        } catch (DateTimeParseException ex) {
            errors.add(new FieldError("date", "Cette date n'existe pas"));
        }
        LocalTime debut = LocalTime.parse(criteres.heureDebut(), HH_MM);
        LocalTime fin = LocalTime.parse(criteres.heureFin(), HH_MM);
        if (!fin.isAfter(debut)) {
            errors.add(new FieldError("heureFin", "L'heure de fin doit être postérieure à l'heure de début"));
        }

        LocalDateTime maintenant = clock.instant().atZone(ZoneId.systemDefault()).toLocalDateTime();
        if (date != null) {
            if (date.isBefore(maintenant.toLocalDate())) {
                errors.add(new FieldError("date", "La date ne peut pas être dans le passé"));
            } else if (date.equals(maintenant.toLocalDate()) && !debut.isAfter(maintenant.toLocalTime())) {
                errors.add(new FieldError("heureDebut", "Ce créneau a déjà commencé : choisissez une heure de début à venir"));
            }
        }
        if (!errors.isEmpty()) {
            throw new BusinessValidationException(errors);
        }
        return new Creneau(date.atTime(debut), date.atTime(fin));
    }

    /** Créneau demandé, sur une seule journée. */
    record Creneau(LocalDateTime debut, LocalDateTime fin) {
    }
}
