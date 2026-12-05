package calmaworkBE.dto;

import calmaworkBE.entities.enums.TypeSalle;

import java.math.BigDecimal;

/**
 * Résultat de {@code TarifService.calculerMeilleurTarif} (US14, utilisé par US15).
 *
 * @param montantHoraire (dureeMinutes / 60) × tarifHoraire, arrondi au millime
 * @param montant        le plus avantageux pour le client : min(montantHoraire, tarifJournalier)
 * @param mode           tarif retenu ; HORAIRE en cas d'égalité
 */
public record CalculTarif(
        TypeSalle typeSalle,
        long dureeMinutes,
        BigDecimal tarifHoraire,
        BigDecimal tarifJournalier,
        BigDecimal montantHoraire,
        BigDecimal montant,
        Mode mode,
        String devise
) {

    public enum Mode {
        HORAIRE,
        JOURNALIER
    }
}
