package calmaworkBE.dto;

import calmaworkBE.entities.enums.TypeSalle;

import java.util.List;

/**
 * Fiche détaillée d'une salle active (US07) : caractéristiques et règles de réservation de son type
 * (horaires, durée maximale, temps de battement), pour que l'utilisateur sache dans quelles conditions réserver.
 */
public record SalleDetailResponse(
        Long id,
        String nom,
        int capacite,
        TypeSalle type,
        String typeLibelle,
        List<EquipementResponse> equipements,
        RegleReservationResponse regleReservation
) {
}
