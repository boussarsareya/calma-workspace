package calmaworkBE.dto;

import jakarta.validation.constraints.NotNull;

/** Corps de PATCH /api/gerant/salles/{id}/status : active (true) ou désactive (false) la salle. */
public record UpdateSalleStatusRequest(
        @NotNull(message = "Le champ actif est obligatoire")
        Boolean actif
) {
}
