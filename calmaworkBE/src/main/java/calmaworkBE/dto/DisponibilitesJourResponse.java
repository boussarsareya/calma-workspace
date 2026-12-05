package calmaworkBE.dto;

import java.util.List;

/**
 * Réponse de GET /api/salles/disponibilites?date=… (US08, recherche de salles) : disponibilité de toutes les salles
 * actives pour une journée, en une seule requête. Heures « HH:mm ». Aucune information sur les réservants.
 *
 * @param heureMin plus tôt ouverture parmi les salles (début de la frise)
 * @param heureMax plus tard fermeture parmi les salles (fin de la frise)
 */
public record DisponibilitesJourResponse(String date, String heureMin, String heureMax, List<SalleDisponibilite> salles) {

    /**
     * @param occupations  réservations actives (non annulées), bornées aux horaires d'ouverture
     * @param plagesLibres périodes réservables (battement et heures passées déjà retirés), au moins une durée minimale
     * @param tarif        null si aucun tarif n'est défini pour le type de la salle
     */
    public record SalleDisponibilite(
            SalleResponse salle,
            CreneauxValidesResponse.Regles regles,
            List<CreneauxValidesResponse.Plage> occupations,
            List<CreneauxValidesResponse.Plage> plagesLibres,
            TarifResponse tarif
    ) {
    }
}
