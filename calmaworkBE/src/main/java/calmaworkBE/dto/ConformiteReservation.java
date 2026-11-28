package calmaworkBE.dto;

import java.util.List;

/**
 * Résultat de {@code RegleReservationService.verifierConformiteRegles} : conforme si aucune violation.
 * Les messages sont prêts à être affichés à l'utilisateur (US08, US13).
 */
public record ConformiteReservation(List<String> violations) {

    public ConformiteReservation {
        violations = List.copyOf(violations);
    }

    public boolean conforme() {
        return violations.isEmpty();
    }
}
