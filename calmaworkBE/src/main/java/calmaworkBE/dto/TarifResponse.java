package calmaworkBE.dto;

import calmaworkBE.entities.enums.TypeSalle;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Tarifs d'un type de salle (US14). {@code configure = false} : aucun tarif défini pour ce type
 * (montants et date null) ; une réservation de ce type ne peut alors pas être chiffrée.
 */
public record TarifResponse(
        TypeSalle typeSalle,
        String typeLibelle,
        BigDecimal tarifHoraire,
        BigDecimal tarifJournalier,
        String devise,
        boolean configure,
        LocalDateTime updatedAt
) {
}
