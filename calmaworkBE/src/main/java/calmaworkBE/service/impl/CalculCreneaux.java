package calmaworkBE.service.impl;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.TreeSet;

/**
 * US13 : calcul pur (sans base de données) des créneaux réservables d'une salle pour une journée.
 * Toutes les heures sont en minutes depuis minuit ; un intervalle [debut, fin[ exclut sa borne de fin.
 * <p>
 * Règle de disponibilité, identique au contrôle de la création (US09) : un créneau [d, f] est libre si, pour chaque
 * réservation active [rd, rf], f <= rd - battement ou d >= rf + battement.
 * <p>
 * Les débuts proposés sont le début de chaque plage libre puis la grille de {@link #PAS_MINUTES} minutes calée sur
 * l'ouverture ; les fins sont des multiples du pas depuis le début, plus la fin la plus tardive autorisée
 * (fin de plage ou durée maximale) si elle ne tombe pas sur la grille.
 */
public final class CalculCreneaux {

    /** Granularité des créneaux proposés. */
    public static final int PAS_MINUTES = 30;

    private CalculCreneaux() {
    }

    public record Intervalle(int debut, int fin) {
    }

    public record Creneau(int debut, List<Integer> fins) {
    }

    public record Resultat(List<Intervalle> plagesLibres, List<Creneau> creneaux) {
    }

    /**
     * @param occupations     réservations actives de la salle (peuvent déborder de la journée)
     * @param debutAuPlusTot  aucun créneau ne commence avant (heure actuelle pour aujourd'hui, 0 sinon)
     */
    public static Resultat calculer(int ouverture, int fermeture, int dureeMax, int battement,
                                    List<Intervalle> occupations, int debutAuPlusTot) {
        // Durée minimale proposée : un pas, ou moins si la durée maximale du type est plus courte
        int dureeMin = Math.min(PAS_MINUTES, dureeMax);
        List<Intervalle> plages = plagesLibres(ouverture, fermeture, battement, occupations, debutAuPlusTot).stream()
                .filter(p -> p.fin() - p.debut() >= dureeMin)
                .toList();

        List<Creneau> creneaux = new ArrayList<>();
        for (Intervalle plage : plages) {
            for (int debut : debutsPossibles(plage, ouverture)) {
                int finMax = Math.min(plage.fin(), debut + dureeMax);
                TreeSet<Integer> fins = new TreeSet<>();
                for (int fin = debut + PAS_MINUTES; fin <= finMax; fin += PAS_MINUTES) {
                    fins.add(fin);
                }
                if (finMax - debut >= dureeMin) {
                    fins.add(finMax);
                }
                if (!fins.isEmpty()) {
                    creneaux.add(new Creneau(debut, List.copyOf(fins)));
                }
            }
        }
        return new Resultat(plages, creneaux);
    }

    /** Plages d'ouverture moins les réservations élargies du temps de battement (et moins le passé). */
    static List<Intervalle> plagesLibres(int ouverture, int fermeture, int battement,
                                         List<Intervalle> occupations, int debutAuPlusTot) {
        List<Intervalle> bloquees = occupations.stream()
                .map(o -> new Intervalle(o.debut() - battement, o.fin() + battement))
                .sorted(Comparator.comparingInt(Intervalle::debut))
                .toList();
        List<Intervalle> libres = new ArrayList<>();
        int curseur = Math.max(ouverture, debutAuPlusTot);
        for (Intervalle bloc : bloquees) {
            if (bloc.debut() >= fermeture) {
                break;
            }
            if (bloc.fin() <= curseur) {
                continue;
            }
            if (bloc.debut() > curseur) {
                libres.add(new Intervalle(curseur, bloc.debut()));
            }
            curseur = Math.max(curseur, bloc.fin());
        }
        if (curseur < fermeture) {
            libres.add(new Intervalle(curseur, fermeture));
        }
        return libres;
    }

    /** Début de la plage, puis chaque point de la grille (ouverture + k × pas) laissant au moins un créneau minimal. */
    private static List<Integer> debutsPossibles(Intervalle plage, int ouverture) {
        List<Integer> debuts = new ArrayList<>();
        debuts.add(plage.debut());
        int decalage = Math.floorMod(plage.debut() - ouverture, PAS_MINUTES);
        int grille = decalage == 0 ? plage.debut() + PAS_MINUTES : plage.debut() + (PAS_MINUTES - decalage);
        for (int d = grille; d < plage.fin(); d += PAS_MINUTES) {
            debuts.add(d);
        }
        return debuts;
    }
}
