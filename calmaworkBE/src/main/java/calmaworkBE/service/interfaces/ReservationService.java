package calmaworkBE.service.interfaces;

import calmaworkBE.dto.CreateReservationRequest;
import calmaworkBE.dto.ReservationCreatedResponse;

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
}
