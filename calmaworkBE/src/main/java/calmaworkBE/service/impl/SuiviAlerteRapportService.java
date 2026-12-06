package calmaworkBE.service.impl;

import calmaworkBE.dao.ReservationPresenceRepository;
import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dto.SuiviAlerteResponse;
import calmaworkBE.dto.SuiviRapportResponse;
import calmaworkBE.entities.Reservation;
import calmaworkBE.entities.enums.StatutPaiement;
import calmaworkBE.entities.enums.StatutReservation;
import calmaworkBE.exception.BusinessValidationException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;

/** Alertes du jour et rapports de période de l'agent de suivi (aucune donnée stockée : tout est calculé). */
@Service
@RequiredArgsConstructor
public class SuiviAlerteRapportService {

    private static final DateTimeFormatter HH_MM = DateTimeFormatter.ofPattern("HH:mm");
    private static final int PERIODE_MAX_JOURS = 92;

    private final ReservationRepository reservationRepository;
    private final ReservationPresenceRepository presenceRepository;
    private final Clock clock;

    /** Un inscrit est « en retard » passé ce délai après le début du créneau sans check-in. */
    @Value("${calma.suivi.retard-minutes:15}")
    private int retardMinutes;

    /** Une arrivée est « imminente » dans ce délai avant le début du créneau. */
    @Value("${calma.suivi.arrivee-imminente-minutes:30}")
    private int imminenteMinutes;

    @Value("${calma.checkin.after-end-minutes:15}")
    private int afterEndMinutes;

    @Transactional(readOnly = true)
    public List<SuiviAlerteResponse> alertesDuJour() {
        LocalDateTime maintenant = LocalDateTime.now(clock);
        LocalDate jour = maintenant.toLocalDate();
        List<Reservation> reservations = reservationRepository.findPourCheckIn(
                jour.atStartOfDay(), jour.plusDays(1).atStartOfDay(), null, null);
        Set<Long> presents = idsAvecPresence(reservations);

        List<SuiviAlerteResponse> alertes = new ArrayList<>();
        for (Reservation r : reservations) {
            boolean present = presents.contains(r.getId());
            if (r.getStatut() == StatutReservation.EN_ATTENTE_AUTORISATION) {
                alertes.add(alerte("AUTORISATION_EN_ATTENTE", "MOYENNE", "Autorisation parentale en attente",
                        "La réservation n'est pas confirmée tant que le parent n'a pas répondu.", r));
                continue;
            }
            if (r.getStatut() != StatutReservation.CONFIRMEE) {
                continue;
            }
            LocalDateTime debut = r.getDateDebut();
            LocalDateTime fin = r.getDateFin();
            if (!present && maintenant.isAfter(fin.plusMinutes(afterEndMinutes))) {
                alertes.add(alerte("ABSENT", "MOYENNE", "Absence constatée",
                        "Créneau terminé sans check-in : la salle est restée vide.", r));
            } else if (!present && maintenant.isAfter(debut.plusMinutes(retardMinutes))) {
                alertes.add(alerte("RETARD", "HAUTE", "Inscrit en retard",
                        "Le créneau a commencé depuis " + ChronoUnit.MINUTES.between(debut, maintenant)
                                + " min et aucune arrivée n'est enregistrée.", r));
            } else if (!present && !maintenant.isAfter(debut)
                    && Duration.between(maintenant, debut).toMinutes() <= imminenteMinutes) {
                alertes.add(alerte("ARRIVEE_IMMINENTE", "INFO", "Arrivée imminente",
                        "Le créneau commence dans " + Duration.between(maintenant, debut).toMinutes() + " min.", r));
            }
            if (r.getStatutPaiement() == StatutPaiement.EN_ATTENTE && maintenant.isAfter(debut)) {
                alertes.add(alerte("PAIEMENT_EN_ATTENTE", "INFO", "Paiement non encaissé",
                        "Le créneau a commencé et le paiement est toujours en attente.", r));
            }
        }
        alertes.sort(Comparator.comparingInt((SuiviAlerteResponse a) -> rang(a.severite()))
                .thenComparing(SuiviAlerteResponse::heureDebut));
        return alertes;
    }

    @Transactional(readOnly = true)
    public SuiviRapportResponse rapport(LocalDate debut, LocalDate fin) {
        LocalDate aujourdhui = LocalDate.now(clock);
        LocalDate d = debut == null ? aujourdhui.minusDays(6) : debut;
        LocalDate f = fin == null ? aujourdhui : fin;
        if (f.isBefore(d)) {
            throw new BusinessValidationException("fin", "La date de fin doit être après la date de début.");
        }
        if (ChronoUnit.DAYS.between(d, f) > PERIODE_MAX_JOURS) {
            throw new BusinessValidationException("fin", "La période ne peut pas dépasser " + PERIODE_MAX_JOURS + " jours.");
        }
        LocalDateTime maintenant = LocalDateTime.now(clock);
        List<Reservation> reservations = reservationRepository.findPourCheckIn(
                d.atStartOfDay(), f.plusDays(1).atStartOfDay(), null, null);
        Set<Long> presents = idsAvecPresence(reservations);

        long confirmees = 0, terminees = 0, annulees = 0, attente = 0, arrivees = 0, absents = 0;
        double heures = 0;
        Map<Long, long[]> salleCompteurs = new LinkedHashMap<>();   // [reservations, arrivees, absents]
        Map<Long, double[]> salleHeures = new LinkedHashMap<>();
        Map<Long, String> salleNoms = new LinkedHashMap<>();
        Map<LocalDate, long[]> jours = new TreeMap<>();
        for (LocalDate j = d; !j.isAfter(f); j = j.plusDays(1)) {
            jours.put(j, new long[3]);
        }

        for (Reservation r : reservations) {
            switch (r.getStatut()) {
                case CONFIRMEE -> confirmees++;
                case TERMINEE -> terminees++;
                case ANNULEE -> annulees++;
                case EN_ATTENTE_AUTORISATION -> attente++;
            }
            if (r.getStatut() == StatutReservation.ANNULEE || r.getStatut() == StatutReservation.EN_ATTENTE_AUTORISATION) {
                continue;
            }
            double h = Duration.between(r.getDateDebut(), r.getDateFin()).toMinutes() / 60.0;
            boolean present = presents.contains(r.getId());
            boolean absent = !present && maintenant.isAfter(r.getDateFin().plusMinutes(afterEndMinutes));
            heures += h;
            if (present) arrivees++;
            if (absent) absents++;

            Long salleId = r.getSalle().getId();
            salleNoms.putIfAbsent(salleId, r.getSalle().getNom());
            long[] sc = salleCompteurs.computeIfAbsent(salleId, k -> new long[3]);
            double[] sh = salleHeures.computeIfAbsent(salleId, k -> new double[1]);
            sc[0]++; sh[0] += h;
            if (present) sc[1]++;
            if (absent) sc[2]++;
            long[] jc = jours.get(r.getDateDebut().toLocalDate());
            jc[0]++;
            if (present) jc[1]++;
            if (absent) jc[2]++;
        }

        List<SuiviRapportResponse.SalleLigne> parSalle = salleCompteurs.entrySet().stream()
                .map(e -> new SuiviRapportResponse.SalleLigne(e.getKey(), salleNoms.get(e.getKey()),
                        e.getValue()[0], arrondi(salleHeures.get(e.getKey())[0]), e.getValue()[1], e.getValue()[2]))
                .sorted(Comparator.comparingLong(SuiviRapportResponse.SalleLigne::reservations).reversed())
                .toList();
        List<SuiviRapportResponse.JourLigne> parJour = jours.entrySet().stream()
                .map(e -> new SuiviRapportResponse.JourLigne(e.getKey().toString(), e.getValue()[0], e.getValue()[1], e.getValue()[2]))
                .collect(Collectors.toList());
        Integer taux = arrivees + absents == 0 ? null : (int) Math.round(100.0 * arrivees / (arrivees + absents));

        return new SuiviRapportResponse(d.toString(), f.toString(), reservations.size(), confirmees, terminees,
                annulees, attente, arrivees, absents, taux, arrondi(heures), parSalle, parJour);
    }

    private Set<Long> idsAvecPresence(List<Reservation> reservations) {
        if (reservations.isEmpty()) {
            return Set.of();
        }
        return presenceRepository.findByReservationIdIn(reservations.stream().map(Reservation::getId).toList())
                .stream().map(p -> p.getReservation().getId()).collect(Collectors.toSet());
    }

    private SuiviAlerteResponse alerte(String type, String severite, String titre, String message, Reservation r) {
        String inscrit = r.getUser() == null ? "—" : r.getUser().getPrenom() + " " + r.getUser().getNom();
        return new SuiviAlerteResponse(type, severite, titre, message, r.getId(), r.getSalle().getNom(), inscrit,
                r.getDateDebut().toLocalDate().toString(), r.getDateDebut().format(HH_MM), r.getDateFin().format(HH_MM));
    }

    private static int rang(String severite) {
        return switch (severite) {
            case "HAUTE" -> 0;
            case "MOYENNE" -> 1;
            default -> 2;
        };
    }

    private static double arrondi(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
