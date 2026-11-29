package calmaworkBE.service.interfaces;

import calmaworkBE.dto.PlanningRequest;
import calmaworkBE.dto.PlanningResponse;
import calmaworkBE.dto.RechercheDisponibiliteRequest;
import calmaworkBE.dto.SalleDetailResponse;
import calmaworkBE.dto.SalleResponse;

import java.util.List;

/**
 * Consultation des salles (US07) et recherche de disponibilités (US08) par tout utilisateur connecté. Seules les salles actives sont proposées :
 * une salle désactivée par le gérant (US05) n'apparaît plus.
 */
public interface SalleConsultationService {

    /** Salles actives, triées par nom. */
    List<SalleResponse> listSallesActives();

    /**
     * Détail d'une salle active, avec les règles de réservation de son type.
     *
     * @throws calmaworkBE.exception.ResourceNotFoundException si la salle n'existe pas ou est désactivée
     */
    SalleDetailResponse getSalleActive(Long id);

    /**
     * US08 : salles disponibles sur un créneau d'une journée, triées par nom. Une salle est proposée si et seulement si
     * elle est active, sa capacité couvre le nombre de personnes, le créneau respecte les règles de son type
     * (horaires, durée maximale) et aucune réservation ne le chevauche, temps de battement du type compris.
     * Une salle qui ne convient pas est simplement exclue : la liste peut être vide.
     *
     * @throws calmaworkBE.exception.BusinessValidationException si les critères sont incohérents (date inexistante,
     *                                                           fin avant début, créneau passé)
     */
    List<SalleResponse> rechercherDisponibles(RechercheDisponibiliteRequest criteres);

    /**
     * US08 (calendrier) : planning du jour des salles actives de capacité suffisante, triées par nom, avec pour
     * chacune sa règle, ses réservations, ses temps de battement et ses plages libres (même logique que la recherche).
     *
     * @throws calmaworkBE.exception.BusinessValidationException si la date est inexistante ou passée, ou le type inconnu
     */
    PlanningResponse planning(PlanningRequest criteres);
}
