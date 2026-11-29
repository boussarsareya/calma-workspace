package calmaworkBE.service;

import calmaworkBE.service.impl.DisponibiliteCalculator;
import calmaworkBE.service.impl.DisponibiliteCalculator.Intervalle;
import calmaworkBE.service.impl.DisponibiliteCalculator.PlanningJour;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * US08 (CW123-47, CW123-48) : calcul des réservations, temps de battement et plages libres d'une salle.
 * Règles par défaut : 08:00-20:00, battement 15 min.
 */
class DisponibiliteCalculatorTest {

    private static final int H8 = 8 * 60;
    private static final int H20 = 20 * 60;

    private static int h(String hhmm) {
        String[] p = hhmm.split(":");
        return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]);
    }

    private static Intervalle i(String debut, String fin) {
        return new Intervalle(h(debut), h(fin));
    }

    private static PlanningJour planifier(int battement, Integer pasAvant, Intervalle... reservations) {
        return DisponibiliteCalculator.planifier(H8, H20, battement, List.of(reservations), pasAvant);
    }

    @Test
    @DisplayName("Test 1 - salle libre toute la journée : une plage de l'ouverture à la fermeture")
    void libreToutLeJour() {
        PlanningJour jour = planifier(15, null);

        assertThat(jour.occupations()).isEmpty();
        assertThat(jour.blocagesBattement()).isEmpty();
        assertThat(jour.creneauxLibres()).containsExactly(i("08:00", "20:00"));
    }

    @Test
    @DisplayName("Test 2 - réservation au milieu : battement avant et après, deux plages libres")
    void reservationAuMilieu() {
        PlanningJour jour = planifier(15, null, i("10:00", "12:00"));

        assertThat(jour.occupations()).containsExactly(i("10:00", "12:00"));
        assertThat(jour.blocagesBattement()).containsExactly(i("09:45", "10:00"), i("12:00", "12:15"));
        assertThat(jour.creneauxLibres()).containsExactly(i("08:00", "09:45"), i("12:15", "20:00"));
    }

    @Test
    @DisplayName("Test 3 - deux réservations proches : battements fusionnés, aucune plage entre les deux")
    void battementsFusionnes() {
        PlanningJour jour = planifier(15, null, i("09:00", "10:30"), i("11:00", "12:00"));

        assertThat(jour.blocagesBattement()).containsExactly(i("08:45", "09:00"), i("10:30", "11:00"), i("12:00", "12:15"));
        assertThat(jour.creneauxLibres()).containsExactly(i("08:00", "08:45"), i("12:15", "20:00"));
    }

    @Test
    @DisplayName("Test 4 - début et fin de journée : battement borné aux horaires d'ouverture")
    void bornesDeJournee() {
        PlanningJour jour = planifier(15, null, i("08:00", "09:00"), i("19:00", "20:00"));

        assertThat(jour.blocagesBattement()).containsExactly(i("09:00", "09:15"), i("18:45", "19:00"));
        assertThat(jour.creneauxLibres()).containsExactly(i("09:15", "18:45"));
    }

    @Test
    @DisplayName("Test 5 - réservation hors horaires : seul le battement qui déborde dans l'ouverture compte")
    void horsHoraires() {
        PlanningJour jour = planifier(15, null, i("06:00", "07:50"));

        assertThat(jour.occupations()).containsExactly(i("06:00", "07:50"));
        assertThat(jour.blocagesBattement()).containsExactly(i("08:00", "08:05"));
        assertThat(jour.creneauxLibres()).containsExactly(i("08:05", "20:00"));
    }

    @Test
    @DisplayName("Test 6 - plage plus courte que la durée minimale utile (30 min) : non proposée")
    void plageTropCourte() {
        // Battement 15 min : 10:15 -> 10:44 (29 min) supprimée ; 10:15 -> 10:45 (30 min exactes) conservée
        assertThat(planifier(15, null, i("08:00", "10:00"), i("10:59", "12:00")).creneauxLibres())
                .containsExactly(i("12:15", "20:00"));
        assertThat(planifier(15, null, i("08:00", "10:00"), i("11:00", "12:00")).creneauxLibres())
                .containsExactly(i("10:15", "10:45"), i("12:15", "20:00"));
        assertThat(planifier(0, null, i("08:00", "10:00"), i("10:30", "20:00")).creneauxLibres())
                .containsExactly(i("10:00", "10:30"));
        assertThat(planifier(0, null, i("08:00", "10:00"), i("10:29", "20:00")).creneauxLibres()).isEmpty();
    }

    @Test
    @DisplayName("Test 7 - aujourd'hui : pas de plage libre avant l'heure courante arrondie au quart d'heure")
    void aujourdhui() {
        int pasAvant = DisponibiliteCalculator.arrondirAuQuartSuperieur(h("10:07"));

        assertThat(pasAvant).isEqualTo(h("10:15"));
        assertThat(DisponibiliteCalculator.arrondirAuQuartSuperieur(h("10:15"))).isEqualTo(h("10:15"));
        assertThat(planifier(15, pasAvant).creneauxLibres()).containsExactly(i("10:15", "20:00"));
        assertThat(planifier(15, h("19:45")).creneauxLibres()).isEmpty(); // reste 15 min < 30
        assertThat(planifier(15, h("20:00")).creneauxLibres()).isEmpty();
    }

    @Test
    @DisplayName("Test 8 - réservation de la veille débordant sur la journée : occupation bornée à minuit")
    void reservationVeille() {
        PlanningJour jour = planifier(15, null, new Intervalle(-60, h("08:30")));

        assertThat(jour.occupations()).containsExactly(i("00:00", "08:30"));
        assertThat(jour.creneauxLibres()).containsExactly(i("08:45", "20:00"));
    }

    @Test
    @DisplayName("Test 9 - cohérence avec la recherche : un créneau d'une plage libre ne chevauche aucune réservation")
    void coherenceAvecChevauche() {
        LocalDateTime jour = LocalDateTime.of(2026, 12, 3, 0, 0);
        PlanningJour planning = planifier(15, null, i("10:00", "12:00"));
        for (Intervalle libre : planning.creneauxLibres()) {
            assertThat(DisponibiliteCalculator.chevauche(jour.plusMinutes(h("10:00")), jour.plusMinutes(h("12:00")),
                    jour.plusMinutes(libre.debut()), jour.plusMinutes(libre.fin()), 15)).isFalse();
        }
        // Une minute de plus sur la limite : conflit
        assertThat(DisponibiliteCalculator.chevauche(jour.plusMinutes(h("10:00")), jour.plusMinutes(h("12:00")),
                jour.plusMinutes(h("09:00")), jour.plusMinutes(h("09:46")), 15)).isTrue();
    }
}
