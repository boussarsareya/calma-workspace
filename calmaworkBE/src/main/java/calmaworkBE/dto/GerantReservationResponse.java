package calmaworkBE.dto;

import calmaworkBE.entities.enums.StatutPaiement;
import calmaworkBE.entities.enums.StatutReservation;
import calmaworkBE.entities.enums.TypeReservation;
import calmaworkBE.entities.enums.TypeSalle;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Réservation vue du gérant : inclut les informations de l'inscrit (nom, email). */
public record GerantReservationResponse(
        Long id,
        Long userId,
        String inscritNom,
        String inscritEmail,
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
        LocalDateTime createdAt
) {}
