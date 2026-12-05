package calmaworkBE.dto;

import calmaworkBE.entities.enums.ModePaiement;
import jakarta.validation.constraints.NotNull;

public record EnregistrerPaiementRequest(
        @NotNull(message = "L'identifiant de la réservation est obligatoire.") Long reservationId,
        @NotNull(message = "Le mode de paiement est obligatoire.") ModePaiement modePaiement
) {}
