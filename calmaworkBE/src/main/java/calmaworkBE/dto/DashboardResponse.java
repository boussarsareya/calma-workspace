package calmaworkBE.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Tableau de bord du gérant : uniquement des chiffres calculés à partir des données réelles.
 * Une valeur qui n'existe pas encore dans le modèle (ex. réservations « en attente », sans statut) vaut null.
 */
public record DashboardResponse(
        Compteurs agents,
        Compteurs salles,
        Reservations reservations,
        Occupation occupation,
        Evolution evolution,
        List<Activite> activites
) {

    /** total et nombre d'éléments actifs. */
    public record Compteurs(long total, long actifs) {
    }

    /**
     * @param enAttente null : les réservations n'ont pas encore de statut (à brancher avec les US de réservation)
     */
    public record Reservations(long total, long ceMois, long moisPrecedent, Long enAttente) {
    }

    /**
     * Occupation du jour : salles actives ayant au moins une réservation aujourd'hui.
     *
     * @param taux pourcentage arrondi (0-100), null s'il n'y a aucune salle active
     */
    public record Occupation(long sallesActives, long sallesOccupees, long sallesDisponibles, Integer taux) {
    }

    /** Réservations par période (jour, ou semaine pour 3 mois), selon leur date de début. */
    public record Evolution(String periode, String granularite, List<Point> points) {
    }

    public record Point(LocalDate debut, String libelle, long reservations) {
    }

    /** Événement récent, déduit des dates de création / modification enregistrées. */
    public record Activite(String type, String message, LocalDateTime date) {
    }
}
