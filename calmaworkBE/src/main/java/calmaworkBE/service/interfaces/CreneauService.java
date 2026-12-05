package calmaworkBE.service.interfaces;

import calmaworkBE.dto.CreneauxValidesResponse;
import calmaworkBE.dto.DisponibilitesJourResponse;

/** US13 : créneaux disponibles et conformes aux règles de réservation d'une salle. */
public interface CreneauService {

    /**
     * Créneaux réservables d'une salle pour une date : dans les horaires d'ouverture, limités à la durée maximale,
     * hors réservations actives et leur temps de battement, et (aujourd'hui) hors heures passées.
     *
     * @throws calmaworkBE.exception.ResourceNotFoundException   (404) salle inexistante
     * @throws calmaworkBE.exception.BusinessValidationException (400) salle désactivée, date invalide ou passée,
     *                                                           participants < 1 ou > capacité
     */
    CreneauxValidesResponse creneauxValides(Long salleId, String date, int participants);

    /**
     * US08 : disponibilité de toutes les salles actives pour une date (frise de la recherche de salles) : horaires,
     * réservations actives, plages libres (mêmes règles que {@link #creneauxValides}) et tarif.
     *
     * @throws calmaworkBE.exception.BusinessValidationException (400) date invalide ou passée
     */
    DisponibilitesJourResponse disponibilitesDuJour(String date);
}
