package calmaworkBE.service.interfaces;

import calmaworkBE.dto.CreateReservationRequest;
import calmaworkBE.dto.MesReservationsResponse;
import calmaworkBE.dto.ReservationCreatedResponse;
import calmaworkBE.dto.ValidationCreneauResponse;

/** Réservation d'une salle par un inscrit (US09). */
public interface ReservationService {

    /**
     * Crée une réservation CONFIRMEE / EN_ATTENTE de paiement pour l'inscrit identifié par son email.
     * Contrôles, dans l'ordre : salle existante et active, type et nombre de participants (capacité),
     * créneau dans le futur, règles du type de salle (horaires, durée max), puis absence de chevauchement
     * avec une réservation non annulée de la même salle, temps de battement compris.
     *
     * @throws calmaworkBE.exception.BusinessValidationException  (400) si une règle n'est pas respectée
     * @throws calmaworkBE.exception.ReservationConflictException (409) si le créneau n'est pas disponible
     */
    ReservationCreatedResponse creerReservation(String emailInscrit, CreateReservationRequest request);

    /**
     * US13 : pré-validation d'un créneau avant confirmation, avec exactement les contrôles de la création, sans rien
     * enregistrer. La création revérifie tout sous verrou : la pré-validation ne réserve pas le créneau.
     *
     * @throws calmaworkBE.exception.BusinessValidationException  (400) si une règle n'est pas respectée
     * @throws calmaworkBE.exception.ReservationConflictException (409) si le créneau n'est pas disponible
     */
    ValidationCreneauResponse validerCreneau(String emailInscrit, CreateReservationRequest request);

    /**
     * US12 : réservations de l'inscrit, réparties en « à venir » (fin dans le futur et non annulée), de la plus
     * proche à la plus lointaine, et « passées » (fin atteinte, ou annulée), de la plus récente à la plus ancienne.
     * Une réservation CONFIRMEE dont la fin est passée est renvoyée avec le statut TERMINEE.
     */
    MesReservationsResponse mesReservations(String emailInscrit);
}
