package calmaworkBE.service.impl;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Logique de disponibilité d'une salle (US08, CW123-47 / CW123-48), partagée par la recherche de salles disponibles
 * et le planning du jour. Calcul pur, sans accès à la base : les heures sont exprimées en minutes depuis minuit
 * du jour affiché (une réservation de la veille donne des minutes négatives, du lendemain des minutes > 1440).
 * <p>
 * Règle unique de conflit : une réservation existante [d, f] bloque [d - battement, f + battement], bornes exclues.
 * Un créneau inclus dans une plage libre et ne dépassant pas la durée maximale est donc accepté par la recherche.
 */
public final class DisponibiliteCalculator {

    /** Une plage libre plus courte n'est pas proposée (pas de la grille du calendrier). */
    public static final int DUREE_MIN_UTILE_MINUTES = 30;
    /** L'heure courante est arrondie au quart d'heure supérieur pour le premier créneau libre du jour. */
    public static final int ARRONDI_MINUTES = 15;
    private static final int MINUTES_PAR_JOUR = 24 * 60;

    private DisponibiliteCalculator() {
    }

    /** Intervalle [debut, fin[ en minutes depuis minuit. */
    public record Intervalle(int debut, int fin) {

        public int duree() {
            return fin - debut;
        }
    }

    /** Planning calculé d'une salle pour une journée. */
    public record PlanningJour(List<Intervalle> occupations, List<Intervalle> blocagesBattement,
                               List<Intervalle> creneauxLibres) {
    }

    /**
     * Conflit si la réservation existante, élargie du battement de chaque côté, recoupe le créneau demandé.
     * Bornes strictes : finir exactement à « début demandé - battement » (ou commencer à « fin + battement ») est permis.
     */
    public static boolean chevauche(LocalDateTime existantDebut, LocalDateTime existantFin,
                                    LocalDateTime debut, LocalDateTime fin, int battementMinutes) {
        return existantDebut.isBefore(fin.plusMinutes(battementMinutes))
                && existantFin.plusMinutes(battementMinutes).isAfter(debut);
    }

    /**
     * @param ouverture   heure d'ouverture du type de salle (minutes)
     * @param fermeture   heure de fermeture (minutes), après l'ouverture
     * @param battement   temps de battement du type (minutes, >= 0)
     * @param reservations réservations de la salle touchant la journée (minutes, éventuellement hors [0, 1440])
     * @param pasAvant    aucun créneau libre ne commence avant cette minute (heure courante arrondie si la date est
     *                    aujourd'hui), null sinon
     */
    public static PlanningJour planifier(int ouverture, int fermeture, int battement, List<Intervalle> reservations,
                                         Integer pasAvant) {
        List<Intervalle> occupations = reservations.stream()
                .map(r -> new Intervalle(Math.max(r.debut(), 0), Math.min(r.fin(), MINUTES_PAR_JOUR)))
                .filter(r -> r.duree() > 0)
                .sorted(Comparator.comparingInt(Intervalle::debut))
                .toList();

        List<Intervalle> bloque = fusionner(reservations.stream()
                .map(r -> new Intervalle(r.debut() - battement, r.fin() + battement))
                .toList());

        // Battement : partie bloquée, hors réservations elles-mêmes, bornée aux horaires d'ouverture
        List<Intervalle> battements = new ArrayList<>();
        for (Intervalle b : bloque) {
            Intervalle borne = new Intervalle(Math.max(b.debut(), ouverture), Math.min(b.fin(), fermeture));
            if (borne.duree() > 0) {
                battements.addAll(soustraire(borne, occupations));
            }
        }

        int debutLibre = pasAvant == null ? ouverture : Math.max(ouverture, pasAvant);
        List<Intervalle> libres = debutLibre >= fermeture ? List.of()
                : soustraire(new Intervalle(debutLibre, fermeture), bloque).stream()
                        .filter(l -> l.duree() >= DUREE_MIN_UTILE_MINUTES)
                        .toList();

        return new PlanningJour(occupations, List.copyOf(battements), libres);
    }

    /** Minute courante arrondie au quart d'heure supérieur (10:07 -> 10:15, 10:15 -> 10:15). */
    public static int arrondirAuQuartSuperieur(int minute) {
        return (minute + ARRONDI_MINUTES - 1) / ARRONDI_MINUTES * ARRONDI_MINUTES;
    }

    /** Union triée : les intervalles qui se chevauchent ou se touchent sont fusionnés. */
    static List<Intervalle> fusionner(List<Intervalle> intervalles) {
        List<Intervalle> tries = intervalles.stream()
                .filter(i -> i.duree() > 0)
                .sorted(Comparator.comparingInt(Intervalle::debut))
                .toList();
        List<Intervalle> result = new ArrayList<>();
        for (Intervalle i : tries) {
            if (!result.isEmpty() && i.debut() <= result.getLast().fin()) {
                Intervalle last = result.removeLast();
                result.add(new Intervalle(last.debut(), Math.max(last.fin(), i.fin())));
            } else {
                result.add(i);
            }
        }
        return result;
    }

    /** Base privée de l'union des retraits. */
    static List<Intervalle> soustraire(Intervalle base, List<Intervalle> retraits) {
        List<Intervalle> result = new ArrayList<>();
        int curseur = base.debut();
        for (Intervalle r : fusionner(retraits)) {
            if (r.fin() <= curseur || r.debut() >= base.fin()) {
                continue;
            }
            if (r.debut() > curseur) {
                result.add(new Intervalle(curseur, r.debut()));
            }
            curseur = Math.max(curseur, r.fin());
        }
        if (curseur < base.fin()) {
            result.add(new Intervalle(curseur, base.fin()));
        }
        return result;
    }
}
