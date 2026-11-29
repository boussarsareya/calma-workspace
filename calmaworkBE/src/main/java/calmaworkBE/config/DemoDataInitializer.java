package calmaworkBE.config;

import calmaworkBE.dao.EquipementRepository;
import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.entities.Equipement;
import calmaworkBE.entities.Reservation;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.enums.TypeSalle;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Données de démonstration du calendrier des disponibilités (US08) : quelques salles et réservations sur aujourd'hui
 * et les deux jours suivants, pour voir des créneaux occupés, des temps de battement et des plages libres.
 * <p>
 * Actif uniquement avec le profil « dev » (variable SPRING_PROFILES_ACTIVE=dev) : jamais en test ni en production.
 * Idempotent : une salle existante (même nom) est réutilisée, et un jour déjà garni n'est pas recréé.
 */
@Component
@Profile("dev")
public class DemoDataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataInitializer.class);
    private static final int NB_JOURS = 3;

    private final SalleRepository salleRepository;
    private final EquipementRepository equipementRepository;
    private final ReservationRepository reservationRepository;
    private final Clock clock;

    public DemoDataInitializer(SalleRepository salleRepository, EquipementRepository equipementRepository,
                               ReservationRepository reservationRepository, Clock clock) {
        this.salleRepository = salleRepository;
        this.equipementRepository = equipementRepository;
        this.reservationRepository = reservationRepository;
        this.clock = clock;
    }

    /** Salle de démonstration et ses réservations du jour (heures de début et de fin, règles par défaut 08:00-20:00). */
    private record SalleDemo(String nom, int capacite, TypeSalle type, List<String> equipements, List<String[]> creneaux) {
    }

    private static final List<SalleDemo> SALLES = List.of(
            // 10:30 + 15 min et 11:00 - 15 min se touchent : les deux battements fusionnent
            new SalleDemo("Salle Atlas", 12, TypeSalle.SALLE_REUNION, List.of("Projecteur", "Wi-Fi", "Écran"),
                    List.of(new String[]{"09:00", "10:30"}, new String[]{"11:00", "12:00"}, new String[]{"14:00", "16:00"})),
            new SalleDemo("Salle Orion", 20, TypeSalle.SALLE_FORMATION_GROUPE, List.of("Projecteur", "Tableau blanc", "Wi-Fi"),
                    List.of(new String[]{"09:30", "12:30"}, new String[]{"15:00", "17:00"})),
            new SalleDemo("Salle Brume", 1, TypeSalle.SALLE_INDIVIDUELLE, List.of("Wi-Fi"),
                    List.of(new String[]{"08:00", "10:00"}, new String[]{"13:00", "14:00"})),
            new SalleDemo("Salle Zéphyr", 6, TypeSalle.SALLE_REVISION, List.of("Wi-Fi", "Tableau blanc", "Climatisation"),
                    List.of(new String[]{"10:00", "11:00"}, new String[]{"16:30", "18:00"})));

    @Override
    @Transactional
    public void run(String... args) {
        LocalDate aujourdhui = LocalDate.now(clock.withZone(ZoneId.systemDefault()));
        int creees = 0;
        for (SalleDemo demo : SALLES) {
            Salle salle = salleRepository.findAll().stream()
                    .filter(s -> s.getNom().equalsIgnoreCase(demo.nom()))
                    .findFirst()
                    .orElseGet(() -> salleRepository.save(Salle.builder().nom(demo.nom()).capacite(demo.capacite())
                            .type(demo.type()).equipements(equipements(demo.equipements())).actif(true).build()));
            for (int j = 0; j < NB_JOURS; j++) {
                LocalDate jour = aujourdhui.plusDays(j);
                boolean dejaGarni = !reservationRepository.findCreneauxOccupes(List.of(salle.getId()),
                        jour.atStartOfDay(), jour.plusDays(1).atStartOfDay()).isEmpty();
                if (dejaGarni) {
                    continue;
                }
                for (String[] c : demo.creneaux()) {
                    reservationRepository.save(Reservation.builder().salle(salle)
                            .dateDebut(jour.atTime(LocalTime.parse(c[0]))).dateFin(jour.atTime(LocalTime.parse(c[1]))).build());
                    creees++;
                }
            }
        }
        log.info("Profil dev : données de démonstration prêtes ({} réservation(s) créée(s))", creees);
    }

    /** Équipements du catalogue (migration V4) ; un nom absent est ignoré. */
    private Set<Equipement> equipements(List<String> noms) {
        Set<Equipement> result = new HashSet<>();
        noms.forEach(nom -> equipementRepository.findByNomIgnoreCase(nom).ifPresent(result::add));
        return result;
    }
}
