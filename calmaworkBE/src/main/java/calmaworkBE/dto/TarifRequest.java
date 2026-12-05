package calmaworkBE.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

/**
 * Corps de PUT /api/tarifs/{typeSalle} (US14). Montants en dinars (TND), 3 décimales au plus (millimes).
 * La règle croisée (journalier >= horaire) est vérifiée par le service.
 */
public record TarifRequest(
        @NotNull(message = "Le tarif horaire est obligatoire")
        @DecimalMin(value = "0", inclusive = false, message = "Le tarif horaire doit être supérieur à 0")
        @DecimalMax(value = "100000", message = "Le tarif horaire ne peut pas dépasser 100 000")
        @Digits(integer = 6, fraction = 3, message = "Le tarif horaire a au plus 3 décimales")
        BigDecimal tarifHoraire,

        @NotNull(message = "Le tarif journalier est obligatoire")
        @DecimalMin(value = "0", inclusive = false, message = "Le tarif journalier doit être supérieur à 0")
        @DecimalMax(value = "100000", message = "Le tarif journalier ne peut pas dépasser 100 000")
        @Digits(integer = 6, fraction = 3, message = "Le tarif journalier a au plus 3 décimales")
        BigDecimal tarifJournalier
) {
}
