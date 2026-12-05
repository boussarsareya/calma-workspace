package calmaworkBE.service.interfaces;

import calmaworkBE.dto.CreateReservationRequest;
import calmaworkBE.dto.MesReservationsResponse;
import calmaworkBE.dto.ReservationCreatedResponse;
import calmaworkBE.dto.ReservationPreviewResponse;
import calmaworkBE.dto.ReservationResponse;
import calmaworkBE.dto.ValidationCreneauResponse;

/** Réservation d'une salle par un inscrit (US09, US12, US13, US15 + annulation/modification US1). */
public interface ReservationService {

    /**
     * Crée une réservation pour l'inscrit identifié par son email.
     * Si l'inscrit est un élève du secondaire et fournit un emailParent, la réservation est créée
     * avec le statut EN_ATTENTE_AUTORISATION et un e-mail est envoyé au parent.
     */
    ReservationCreatedResponse creerReservation(String emailInscrit, CreateReservationRequest request);

    /** US13 : pré-validation d'un créneau sans persistance. */
    ValidationCreneauResponse validerCreneau(String emailInscrit, CreateReservationRequest request);

    /** US15 : aperçu tarif + récap sans persistance. */
    ReservationPreviewResponse previewReservation(String emailInscrit, CreateReservationRequest request);

    /** US12 : réservations de l'inscrit, réparties en « à venir » et « passées ». */
    MesReservationsResponse mesReservations(String emailInscrit);

    /**
     * US1 : annule la réservation. 404 si introuvable ou n'appartient pas à l'inscrit.
     * 400 si déjà annulée ou passée.
     */
    ReservationResponse annuler(String emailInscrit, Long reservationId);

    /**
     * US1 : aperçu de la modification sans persistance (mêmes contrôles que la création,
     * hors conflit avec la réservation actuelle).
     */
    ReservationPreviewResponse previewModification(String emailInscrit, Long reservationId,
                                                   CreateReservationRequest request);

    /**
     * US1 : modifie la réservation. Mêmes contrôles que la création, en excluant la réservation
     * actuelle du conflit de chevauchement.
     * 404 si introuvable, 400/409 si les contrôles échouent.
     */
    ReservationResponse modifier(String emailInscrit, Long reservationId, CreateReservationRequest request);
}
