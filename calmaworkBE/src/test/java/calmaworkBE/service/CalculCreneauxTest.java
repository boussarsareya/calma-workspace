package calmaworkBE.service;

import calmaworkBE.service.impl.CalculCreneaux;
import calmaworkBE.service.impl.CalculCreneaux.Creneau;
import calmaworkBE.service.impl.CalculCreneaux.Intervalle;
import calmaworkBE.service.impl.CalculCreneaux.Resultat;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** US13 : calcul des créneaux conformes (minutes depuis minuit). */
class CalculCreneauxTest {

    private static int h(int heure, int minute) {
        return heure * 60 + minute;
    }

    private static Creneau creneau(Resultat r, int debut) {
        return r.creneaux().stream().filter(c -> c.debut() == debut).findFirst().orElse(null);
    }

    @Test
    @DisplayName("Test 1 - horaires d'ouverture et durée maximale respectés par tous les créneaux")
    void horairesEtDureeMax() {
        Resultat r = CalculCreneaux.calculer(h(8, 0), h(12, 0), 120, 15, List.of(), 0);

        assertThat(r.plagesLibres()).containsExactly(new Intervalle(h(8, 0), h(12, 0)));
        assertThat(r.creneaux()).allSatisfy(c -> {
            assertThat(c.debut()).isGreaterThanOrEqualTo(h(8, 0));
            assertThat(c.fins()).allSatisfy(fin -> {
                assertThat(fin).isLessThanOrEqualTo(h(12, 0));
                assertThat(fin - c.debut()).isBetween(30, 120);
            });
        });
        assertThat(creneau(r, h(8, 0)).fins()).containsExactly(h(8, 30), h(9, 0), h(9, 30), h(10, 0));
        assertThat(creneau(r, h(11, 30)).fins()).containsExactly(h(12, 0));
        assertThat(r.creneaux()).extracting(Creneau::debut).doesNotContain(h(12, 0));
    }

    @Test
    @DisplayName("Durée max non multiple du pas (45 min) : proposée comme dernière fin")
    void dureeMaxHorsGrille() {
        Resultat r = CalculCreneaux.calculer(h(8, 0), h(10, 0), 45, 0, List.of(), 0);
        assertThat(creneau(r, h(8, 0)).fins()).containsExactly(h(8, 30), h(8, 45));
    }

    @Test
    @DisplayName("Test 2 - réservation 10:00-11:00 + battement 15 min : rien entre 09:45 et 11:15")
    void battementExclu() {
        Resultat r = CalculCreneaux.calculer(h(8, 0), h(13, 0), 240, 15,
                List.of(new Intervalle(h(10, 0), h(11, 0))), 0);

        assertThat(r.plagesLibres()).containsExactly(
                new Intervalle(h(8, 0), h(9, 45)), new Intervalle(h(11, 15), h(13, 0)));
        // Aucun créneau ne touche la zone [09:45, 11:15[
        assertThat(r.creneaux()).allSatisfy(c -> assertThat(c.fins()).allSatisfy(fin ->
                assertThat(fin <= h(9, 45) || c.debut() >= h(11, 15)).isTrue()));
        // Fin de plage hors grille proposée ; début juste après le battement proposé
        assertThat(creneau(r, h(8, 0)).fins()).contains(h(9, 30), h(9, 45)).doesNotContain(h(10, 0));
        assertThat(creneau(r, h(9, 30))).isNull(); // 15 min seulement avant la zone tampon
        assertThat(creneau(r, h(11, 15)).fins()).first().isEqualTo(h(11, 45));
        assertThat(r.creneaux()).extracting(Creneau::debut).contains(h(11, 30), h(12, 0));
    }

    @Test
    @DisplayName("Plusieurs réservations, dans le désordre, et battement qui déborde de l'ouverture")
    void plusieursReservations() {
        Resultat r = CalculCreneaux.calculer(h(8, 0), h(18, 0), 240, 30, List.of(
                new Intervalle(h(14, 0), h(16, 0)), new Intervalle(h(7, 0), h(8, 15))), 0);
        assertThat(r.plagesLibres()).containsExactly(
                new Intervalle(h(8, 45), h(13, 30)), new Intervalle(h(16, 30), h(18, 0)));
    }

    @Test
    @DisplayName("Aujourd'hui : rien avant l'heure au plus tôt ; plage trop courte ignorée")
    void debutAuPlusTotEtPlageCourte() {
        Resultat r = CalculCreneaux.calculer(h(8, 0), h(12, 0), 120, 0, List.of(), h(10, 5));
        assertThat(r.creneaux()).extracting(Creneau::debut).containsExactly(h(10, 5), h(10, 30), h(11, 0), h(11, 30));

        Resultat court = CalculCreneaux.calculer(h(8, 0), h(12, 0), 120, 0, List.of(), h(11, 40));
        assertThat(court.plagesLibres()).isEmpty();
        assertThat(court.creneaux()).isEmpty();
    }
}
