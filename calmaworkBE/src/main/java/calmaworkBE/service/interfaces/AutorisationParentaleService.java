package calmaworkBE.service.interfaces;

import calmaworkBE.dto.AutorisationHistoriqueResponse;
import calmaworkBE.dto.AutorisationParentaleResponse;
import calmaworkBE.dto.DecisionAutorisationRequest;
import calmaworkBE.dto.ParentDemandeResponse;
import calmaworkBE.entities.Reservation;

import java.util.List;

public interface AutorisationParentaleService {

    /**
     * Retourne les informations de la demande d'autorisation identifiée par le jeton.
     * Si le jeton est expiré, le statut est mis à jour vers EXPIREE et la réservation annulée.
     * 404 si le jeton est inconnu.
     */
    AutorisationParentaleResponse getParToken(String token);

    /**
     * Enregistre la décision parentale (APPROUVEE ou REFUSEE).
     * <ul>
     *   <li>APPROUVEE : réservation → CONFIRMEE (ou ANNULEE + statut CRENEAU_INDISPONIBLE si le créneau n'est plus libre)</li>
     *   <li>REFUSEE   : réservation → ANNULEE</li>
     * </ul>
     * 404 si jeton inconnu, 410 si expiré, 409 si déjà traité.
     */
    AutorisationParentaleResponse prendreDecision(String token, DecisionAutorisationRequest request);

    /**
     * Crée une demande d'autorisation pour la réservation donnée et envoie l'e-mail au parent.
     * Appelé par ReservationServiceImpl lors de la création d'une réservation par un ELEVE_SECONDAIRE.
     */
    void creerAutorisation(Reservation reservation, String emailParent);

    /** L'élève annule sa réservation : une demande encore en attente est close et son lien désactivé. */
    void cloreSiEnAttente(Reservation reservation);

    /** Historique consultatif des demandes de l'élève connecté. */
    List<AutorisationHistoriqueResponse> historiqueEleve(String emailEleve);

    /** Historique consultatif de toutes les demandes (gérant, lecture seule). */
    List<AutorisationHistoriqueResponse> historiqueComplet();

    /** Tâche planifiée : rappels au parent et expiration des demandes sans réponse. */
    void traiterEcheances();

    /** Profil parental : toutes les demandes (donc les réservations des enfants) adressées à ce parent. */
    List<ParentDemandeResponse> demandesDuParent(String emailParent);

    /** Décision prise depuis le profil parental ; 404 si la demande n'est pas adressée à ce parent. */
    ParentDemandeResponse decisionDuParent(Long id, String emailParent, DecisionAutorisationRequest request);
}
