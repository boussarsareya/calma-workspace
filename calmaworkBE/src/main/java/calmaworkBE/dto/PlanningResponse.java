package calmaworkBE.dto;

import calmaworkBE.entities.enums.TypeSalle;

import java.util.List;

/**
 * Planning du jour des salles actives (US08, calendrier des disponibilités). Heures au format « HH:mm » du jour
 * demandé. Aucune donnée personnelle : une réservation n'est décrite que par son créneau.
 *
 * @param plageAffichage de l'ouverture la plus tôt à la fermeture la plus tardive des types de salles affichés
 */
public record PlanningResponse(String date, Plage plageAffichage, List<SallePlanning> salles) {

    /** Créneau [debut, fin[ « HH:mm ». */
    public record Plage(String debut, String fin) {
    }

    /**
     * @param regle             règle effective du type (valeurs par défaut si non paramétré)
     * @param occupations       réservations existantes
     * @param blocagesBattement temps de battement avant / après les réservations, bornés aux horaires d'ouverture
     * @param creneauxLibres    plages continues où une réservation est possible (durée maximale : voir regle)
     */
    public record SallePlanning(
            Long id,
            String nom,
            int capacite,
            TypeSalle type,
            String typeLibelle,
            List<EquipementResponse> equipements,
            RegleReservationResponse regle,
            List<Plage> occupations,
            List<Plage> blocagesBattement,
            List<Plage> creneauxLibres
    ) {
    }
}
