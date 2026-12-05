package calmaworkBE.service.impl;

import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dto.CreneauxValidesResponse;
import calmaworkBE.dto.DisponibilitesJourResponse;
import calmaworkBE.dto.TarifResponse;
import calmaworkBE.entities.Reservation;
import calmaworkBE.mapper.SalleMapper;
import calmaworkBE.service.interfaces.TarifService;
import org.springframework.data.domain.Sort;
import calmaworkBE.dto.RegleReservationResponse;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.enums.StatutReservation;
import calmaworkBE.entities.enums.TypeSalle;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.exception.ResourceNotFoundException;
import calmaworkBE.service.impl.CalculCreneaux.Intervalle;
import calmaworkBE.service.interfaces.CreneauService;
import calmaworkBE.service.interfaces.RegleReservationService;
import lombok.RequiredArgsConstructor;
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
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CreneauServiceImpl implements CreneauService {

    private static final DateTimeFormatter ISO_DATE = DateTimeFormatter.ofPattern("uuuu-MM-dd")
            .withResolverStyle(ResolverStyle.STRICT);
    /** Les débuts proposés aujourd'hui sont arrondis aux 5 minutes suivantes. */
    private static final int ARRONDI_MINUTES = 5;

    private final SalleRepository salleRepository;
    private final ReservationRepository reservationRepository;
    private final RegleReservationService regleService;
    private final TarifService tarifService;
    private final SalleMapper salleMapper;
    private final Clock clock;

    @Override
    @Transactional(readOnly = true)
    public CreneauxValidesResponse creneauxValides(Long salleId, String dateValue, int participants) {
        LocalDate date = parseDate(dateValue);
        Salle salle = salleRepository.findById(salleId)
                .orElseThrow(() -> new ResourceNotFoundException("Salle introuvable"));
        if (!salle.isActif()) {
            throw new BusinessValidationException("salleId", "Cette salle n'est plus proposée à la réservation");
        }
        if (participants < 1) {
            throw new BusinessValidationException("participants", "Le nombre de participants doit être au moins 1");
        }
        if (participants > salle.getCapacite()) {
            throw new BusinessValidationException("participants",
                    "La salle « %s » accueille au maximum %d personne%s : choisissez une salle plus grande"
                            .formatted(salle.getNom(), salle.getCapacite(), salle.getCapacite() > 1 ? "s" : ""));
        }
        LocalDateTime maintenant = LocalDateTime.now(clock.withZone(ZoneId.systemDefault()));
        if (date.isBefore(maintenant.toLocalDate())) {
            throw new BusinessValidationException("date", "Cette date est déjà passée");
        }

        RegleReservationResponse regle = regleService.getRegle(salle.getType());
        int battement = regle.tempsBattementMinutes();
        LocalDateTime minuit = date.atStartOfDay();

        // Réservations actives de la journée, y compris celles dont le battement déborde sur cette date
        List<Intervalle> occupations = reservationRepository.findChevauchements(salle.getId(),
                        minuit.minusMinutes(battement), minuit.plusDays(1).plusMinutes(battement), StatutReservation.ANNULEE)
                .stream()
                .map(r -> new Intervalle(minutesDepuis(minuit, r.getDateDebut()), minutesDepuis(minuit, r.getDateFin())))
                .toList();

        int debutAuPlusTot = debutAuPlusTot(date, maintenant);

        CalculCreneaux.Resultat resultat = CalculCreneaux.calculer(minutes(regle.heureOuverture()),
                minutes(regle.heureFermeture()), regle.dureeMaxMinutes(), battement, occupations, debutAuPlusTot);

        return new CreneauxValidesResponse(salle.getId(), salle.getNom(), salle.getType().getLibelle(),
                salle.getCapacite(), date.toString(), participants,
                new CreneauxValidesResponse.Regles(regle.heureOuverture(), regle.heureFermeture(),
                        regle.dureeMaxMinutes(), battement, CalculCreneaux.PAS_MINUTES),
                resultat.plagesLibres().stream()
                        .map(p -> new CreneauxValidesResponse.Plage(hhmm(p.debut()), hhmm(p.fin())))
                        .toList(),
                resultat.creneaux().stream()
                        .map(c -> new CreneauxValidesResponse.Creneau(hhmm(c.debut()),
                                c.fins().stream().map(CreneauServiceImpl::hhmm).toList()))
                        .toList());
    }

    @Override
    @Transactional(readOnly = true)
    public DisponibilitesJourResponse disponibilitesDuJour(String dateValue) {
        LocalDate date = parseDate(dateValue);
        LocalDateTime maintenant = LocalDateTime.now(clock.withZone(ZoneId.systemDefault()));
        if (date.isBefore(maintenant.toLocalDate())) {
            throw new BusinessValidationException("date", "Cette date est déjà passée");
        }
        LocalDateTime minuit = date.atStartOfDay();
        int debutAuPlusTot = debutAuPlusTot(date, maintenant);

        // Une requête par nature de données, puis regroupement en mémoire (pas de N+1)
        List<Salle> salles = salleRepository.findAllByActifTrue(Sort.by("nom", "id"));
        Map<Long, List<Reservation>> parSalle = reservationRepository
                .findActivesEntre(minuit.minusDays(1), minuit.plusDays(2), StatutReservation.ANNULEE).stream()
                .collect(Collectors.groupingBy(r -> r.getSalle().getId()));
        Map<TypeSalle, RegleReservationResponse> regles = new EnumMap<>(TypeSalle.class);
        Map<TypeSalle, TarifResponse> tarifs = new EnumMap<>(TypeSalle.class);

        int heureMin = 24 * 60;
        int heureMax = 0;
        List<DisponibilitesJourResponse.SalleDisponibilite> resultat = new ArrayList<>();
        for (Salle salle : salles) {
            RegleReservationResponse regle = regles.computeIfAbsent(salle.getType(), regleService::getRegle);
            TarifResponse tarif = tarifs.computeIfAbsent(salle.getType(), tarifService::getTarif);
            int ouverture = minutes(regle.heureOuverture());
            int fermeture = minutes(regle.heureFermeture());
            heureMin = Math.min(heureMin, ouverture);
            heureMax = Math.max(heureMax, fermeture);

            List<Intervalle> occupations = parSalle.getOrDefault(salle.getId(), List.of()).stream()
                    .map(r -> new Intervalle(minutesDepuis(minuit, r.getDateDebut()), minutesDepuis(minuit, r.getDateFin())))
                    .toList();
            CalculCreneaux.Resultat calcul = CalculCreneaux.calculer(ouverture, fermeture, regle.dureeMaxMinutes(),
                    regle.tempsBattementMinutes(), occupations, debutAuPlusTot);

            resultat.add(new DisponibilitesJourResponse.SalleDisponibilite(
                    salleMapper.toResponse(salle),
                    new CreneauxValidesResponse.Regles(regle.heureOuverture(), regle.heureFermeture(),
                            regle.dureeMaxMinutes(), regle.tempsBattementMinutes(), CalculCreneaux.PAS_MINUTES),
                    occupations.stream()
                            .filter(o -> o.fin() > ouverture && o.debut() < fermeture)
                            .sorted(Comparator.comparingInt(Intervalle::debut))
                            .map(o -> new CreneauxValidesResponse.Plage(hhmm(Math.max(o.debut(), ouverture)),
                                    hhmm(Math.min(o.fin(), fermeture))))
                            .toList(),
                    calcul.plagesLibres().stream()
                            .map(p -> new CreneauxValidesResponse.Plage(hhmm(p.debut()), hhmm(p.fin())))
                            .toList(),
                    tarif.configure() ? tarif : null));
        }
        if (resultat.isEmpty()) {
            LocalTime ouvertureDefaut = RegleReservationServiceImpl.DEFAUT_OUVERTURE;
            LocalTime fermetureDefaut = RegleReservationServiceImpl.DEFAUT_FERMETURE;
            heureMin = ouvertureDefaut.getHour() * 60 + ouvertureDefaut.getMinute();
            heureMax = fermetureDefaut.getHour() * 60 + fermetureDefaut.getMinute();
        }
        return new DisponibilitesJourResponse(date.toString(), hhmm(heureMin), hhmm(heureMax), resultat);
    }

    /** Aujourd'hui : maintenant arrondi aux 5 minutes suivantes (strictement après) ; 0 pour une date future. */
    private static int debutAuPlusTot(LocalDate date, LocalDateTime maintenant) {
        if (!date.equals(maintenant.toLocalDate())) {
            return 0;
        }
        int minute = maintenant.getHour() * 60 + maintenant.getMinute() + 1;
        return (minute + ARRONDI_MINUTES - 1) / ARRONDI_MINUTES * ARRONDI_MINUTES;
    }

    private static LocalDate parseDate(String value) {
        try {
            return LocalDate.parse(value == null ? "" : value, ISO_DATE);
        } catch (DateTimeParseException e) {
            throw new BusinessValidationException("date", "La date doit être une date valide au format AAAA-MM-JJ");
        }
    }

    private static int minutesDepuis(LocalDateTime minuit, LocalDateTime instant) {
        return (int) Duration.between(minuit, instant).toMinutes();
    }

    private static int minutes(String hhmm) {
        LocalTime t = LocalTime.parse(hhmm);
        return t.getHour() * 60 + t.getMinute();
    }

    private static String hhmm(int minutes) {
        return "%02d:%02d".formatted(minutes / 60, minutes % 60);
    }
}
