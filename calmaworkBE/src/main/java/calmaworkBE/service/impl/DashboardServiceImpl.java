package calmaworkBE.service.impl;

import calmaworkBE.dao.RegleReservationRepository;
import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.DashboardResponse;
import calmaworkBE.dto.DashboardResponse.Activite;
import calmaworkBE.dto.DashboardResponse.Compteurs;
import calmaworkBE.dto.DashboardResponse.Evolution;
import calmaworkBE.dto.DashboardResponse.Occupation;
import calmaworkBE.dto.DashboardResponse.Point;
import calmaworkBE.dto.DashboardResponse.Reservations;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.service.interfaces.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private static final List<Role> AGENT_ROLES = List.of(Role.AGENT_SUIVI, Role.AGENT_PAIEMENT);
    private static final int NB_ACTIVITES = 8;
    private static final Locale FR = Locale.FRENCH;
    private static final DateTimeFormatter JOUR_COURT = DateTimeFormatter.ofPattern("EEE", FR);
    private static final DateTimeFormatter JOUR_MOIS = DateTimeFormatter.ofPattern("d MMM", FR);

    private final UserRepository userRepository;
    private final SalleRepository salleRepository;
    private final ReservationRepository reservationRepository;
    private final RegleReservationRepository regleRepository;
    private final Clock clock;

    @Override
    @Transactional(readOnly = true)
    public DashboardResponse getDashboard(String periode) {
        LocalDate today = LocalDate.now(clock.withZone(ZoneId.systemDefault()));

        Compteurs agents = new Compteurs(userRepository.countByRoleIn(AGENT_ROLES),
                userRepository.countByRoleInAndActifTrue(AGENT_ROLES));
        long sallesActives = salleRepository.countByActifTrue();
        Compteurs salles = new Compteurs(salleRepository.count(), sallesActives);

        LocalDate debutMois = today.withDayOfMonth(1);
        Reservations reservations = new Reservations(
                reservationRepository.count(),
                reservationRepository.countByDateDebutBetween(debutMois.atStartOfDay(), debutMois.plusMonths(1).atStartOfDay()),
                reservationRepository.countByDateDebutBetween(debutMois.minusMonths(1).atStartOfDay(), debutMois.atStartOfDay()),
                null);

        long occupees = reservationRepository.countSallesActivesOccupees(today.atStartOfDay(), today.plusDays(1).atStartOfDay());
        Occupation occupation = new Occupation(sallesActives, occupees, Math.max(0, sallesActives - occupees),
                sallesActives == 0 ? null : (int) Math.round(occupees * 100.0 / sallesActives));

        return new DashboardResponse(agents, salles, reservations, occupation, evolution(periode, today), activites());
    }

    private Evolution evolution(String periode, LocalDate today) {
        String p = periode == null ? "7J" : periode.toUpperCase(Locale.ROOT);
        List<LocalDate> debuts = new ArrayList<>();
        String granularite;
        switch (p) {
            case "7J", "30J" -> {
                int jours = p.equals("7J") ? 7 : 30;
                for (int i = jours - 1; i >= 0; i--) {
                    debuts.add(today.minusDays(i));
                }
                granularite = "JOUR";
            }
            case "3M" -> {
                LocalDate lundi = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
                for (int i = 12; i >= 0; i--) {
                    debuts.add(lundi.minusWeeks(i));
                }
                granularite = "SEMAINE";
            }
            default -> throw new BusinessValidationException("periode", "La période doit être 7J, 30J ou 3M");
        }

        boolean semaine = granularite.equals("SEMAINE");
        LocalDate fin = semaine ? debuts.getLast().plusWeeks(1) : today.plusDays(1);
        List<LocalDateTime> dates = reservationRepository.findDatesDebutBetween(debuts.getFirst().atStartOfDay(), fin.atStartOfDay());

        List<Point> points = new ArrayList<>();
        for (int i = 0; i < debuts.size(); i++) {
            LocalDate debut = debuts.get(i);
            LocalDate finBucket = semaine ? debut.plusWeeks(1) : debut.plusDays(1);
            long n = dates.stream().map(LocalDateTime::toLocalDate)
                    .filter(d -> !d.isBefore(debut) && d.isBefore(finBucket)).count();
            String libelle = semaine || p.equals("30J") ? debut.format(JOUR_MOIS) : capitalize(debut.format(JOUR_COURT));
            points.add(new Point(debut, libelle, n));
        }
        return new Evolution(p, granularite, points);
    }

    /** Activités récentes reconstruites à partir des dates enregistrées (aucun journal dédié n'existe encore). */
    private List<Activite> activites() {
        PageRequest top = PageRequest.of(0, NB_ACTIVITES);
        List<Activite> all = new ArrayList<>();
        reservationRepository.findRecentes(top).forEach(r -> all.add(new Activite("RESERVATION",
                "Nouvelle réservation pour la salle " + r.getSalle().getNom(), r.getDateCreation())));
        userRepository.findByRoleInOrderByDateCreationDesc(AGENT_ROLES, top).forEach(u -> all.add(new Activite("AGENT",
                "Nouvel agent ajouté : " + u.getPrenom() + " " + u.getNom(), u.getDateCreation())));
        salleRepository.findAllByOrderByDateCreationDesc(top).forEach(s -> all.add(new Activite("SALLE",
                "Salle ajoutée : " + s.getNom(), s.getDateCreation())));
        regleRepository.findAllByOrderByUpdatedAtDesc(top).forEach(r -> all.add(new Activite("REGLE",
                "Règles de réservation modifiées : " + r.getTypeSalle().getLibelle(), r.getUpdatedAt())));
        return all.stream()
                .filter(a -> a.date() != null)
                .sorted(Comparator.comparing(Activite::date).reversed())
                .limit(NB_ACTIVITES)
                .toList();
    }

    private static String capitalize(String s) {
        String clean = s.endsWith(".") ? s.substring(0, s.length() - 1) : s;
        return clean.isEmpty() ? clean : Character.toUpperCase(clean.charAt(0)) + clean.substring(1);
    }

}
