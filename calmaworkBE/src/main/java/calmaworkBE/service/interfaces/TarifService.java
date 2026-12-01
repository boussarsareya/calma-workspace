package calmaworkBE.service.interfaces;

import calmaworkBE.dto.CalculTarif;
import calmaworkBE.dto.TarifRequest;
import calmaworkBE.dto.TarifResponse;
import calmaworkBE.entities.enums.TypeSalle;

import java.util.List;

/** Tarification par type de salle (US14). */
public interface TarifService {

    /** Tarifs de tous les types de salle, dans l'ordre de l'enum ; {@code configure = false} pour un type sans tarif. */
    List<TarifResponse> listTarifs();

    TarifResponse getTarif(TypeSalle typeSalle);

    /**
     * Crée ou met à jour (upsert) les tarifs d'un type. Ne touche jamais aux réservations existantes : leur
     * {@code montantTotal} est figé à la création, le nouveau tarif ne vaut que pour les nouvelles réservations.
     *
     * @throws calmaworkBE.exception.BusinessValidationException (400) si le tarif journalier est inférieur à l'horaire
     */
    TarifEnregistre upsertTarif(TypeSalle typeSalle, TarifRequest request);

    /**
     * Montant le plus avantageux pour une réservation de {@code dureeMinutes} : coût horaire
     * {@code (dureeMinutes / 60) × tarifHoraire}, plafonné au tarif journalier.
     *
     * @throws calmaworkBE.exception.BusinessValidationException si aucun tarif n'est défini pour ce type
     *                                                           ou si la durée n'est pas strictement positive
     */
    CalculTarif calculerMeilleurTarif(TypeSalle typeSalle, long dureeMinutes);

    /** @param cree true si le tarif n'existait pas (201), false s'il a été mis à jour (200). */
    record TarifEnregistre(TarifResponse tarif, boolean cree) {
    }
}
