package calmaworkBE.dto;

import jakarta.validation.constraints.NotNull;

/** Corps de PATCH /api/gerant/agents/{id} : active (true) ou désactive (false) l'agent. */
public record UpdateAgentStatusRequest(
        @NotNull(message = "Le champ actif est obligatoire")
        Boolean actif
) {
}
