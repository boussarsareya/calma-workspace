package calmaworkBE.dto;

import calmaworkBE.entities.enums.StatutPaiement;
import calmaworkBE.entities.enums.StatutReservation;
import calmaworkBE.entities.enums.TypeReservation;
import calmaworkBE.entities.enums.TypeSalle;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Détail d'une réservation (US09). {@code date} au format « YYYY-MM-DD », heures au format « HH:mm ». */
public record ReservationResponse(
        Long id,
        Long userId,
        Long salleId,
        String salleNom,
        TypeSalle salleType,
        String salleTypeLibelle,
        String date,
        String heureDebut,
        String heureFin,
        TypeReservation typeReservation,
        int nombreParticipants,
        StatutReservation statut,
        StatutPaiement statutPaiement,
        BigDecimal montantTotal,
        LocalDateTime createdAt,
        String qrCodeToken,
        BigDecimal montantAvantReduction,
        BigDecimal montantReduction,
        BigDecimal heuresInclusesAppliquees,
        Long abonnementId
) {
}
