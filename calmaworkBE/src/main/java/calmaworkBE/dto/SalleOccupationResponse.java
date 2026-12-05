package calmaworkBE.dto;

import calmaworkBE.entities.enums.OccupationStatut;
import calmaworkBE.entities.enums.TypeSalle;

/**
 * US19 : état d'occupation actuel d'une salle active.
 * Les champs *actuel* sont non nuls quand statut == OCCUPEE.
 * Les champs *prochain* sont non nuls quand statut == RESERVATION_A_VENIR.
 */
public record SalleOccupationResponse(
        Long salleId,
        String salleNom,
        TypeSalle salleType,
        String salleTypeLibelle,
        int capacite,
        OccupationStatut statut,
        // Réservation en cours (OCCUPEE)
        Long reservationIdActuelle,
        String inscritNomActuel,
        String heureDebutActuelle,
        String heureFinActuelle,
        // Prochaine réservation (RESERVATION_A_VENIR)
        Long reservationIdProchain,
        String inscritNomProchain,
        String heureDebutProchaine,
        String heureFinProchaine
) {}
