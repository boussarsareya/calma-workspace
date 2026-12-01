package calmaworkBE.dto;

import calmaworkBE.entities.enums.TypeSalle;

import java.time.LocalDateTime;

/**
 * Règles d'un type de salle. {@code parDefaut = true} : le gérant n'a pas encore paramétré ce type,
 * les valeurs par défaut s'appliquent ({@code updatedAt} est alors null).
 */
public record RegleReservationResponse(
        TypeSalle typeSalle,
        String typeLibelle,
        String heureOuverture,
        String heureFermeture,
        int dureeMaxMinutes,
        int tempsBattementMinutes,
        boolean parDefaut,
        LocalDateTime updatedAt
) {
}
