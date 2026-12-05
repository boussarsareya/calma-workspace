package calmaworkBE.service.interfaces;

import calmaworkBE.dto.EquipementResponse;
import calmaworkBE.dto.SalleOccupationResponse;
import calmaworkBE.dto.SalleRequest;
import calmaworkBE.dto.SalleResponse;

import java.util.List;

/** Gestion du parc de salles (réservée au gérant) : US04 (ajout) et US05 (modification, statut, suppression). */
public interface SalleService {

    /** Toutes les salles, actives ou non, de la plus récente à la plus ancienne. */
    List<SalleResponse> listSalles();

    /** Salles actives (proposées à la réservation), par ordre alphabétique : catalogue des inscrits (US09). */
    List<SalleResponse> listSallesActives();

    /**
     * @throws calmaworkBE.exception.SalleNomAlreadyUsedException si le nom est déjà pris
     * @throws calmaworkBE.exception.BusinessValidationException  si un équipement sélectionné n'existe pas
     */
    SalleResponse createSalle(SalleRequest request);

    /**
     * Remplace nom, capacité, type et équipements.
     *
     * @throws calmaworkBE.exception.ResourceNotFoundException    si la salle n'existe pas
     * @throws calmaworkBE.exception.SalleNomAlreadyUsedException si le nom est pris par une autre salle
     * @throws calmaworkBE.exception.BusinessValidationException  si un équipement sélectionné n'existe pas
     */
    SalleResponse updateSalle(Long id, SalleRequest request);

    /**
     * Active ou désactive une salle. Désactivée, elle reste en base mais n'est plus proposée à la réservation.
     *
     * @throws calmaworkBE.exception.ResourceNotFoundException si la salle n'existe pas
     */
    SalleResponse setActif(Long id, boolean actif);

    /**
     * Suppression définitive, seulement si aucune réservation (passée ou à venir) n'est liée à la salle.
     *
     * @throws calmaworkBE.exception.ResourceNotFoundException     si la salle n'existe pas
     * @throws calmaworkBE.exception.SalleHasReservationsException si des réservations sont liées
     */
    void deleteSalle(Long id);

    /** US19 : état d'occupation actuel de toutes les salles actives. */
    List<SalleOccupationResponse> occupationActuelle();

    /** Catalogue des équipements, par ordre alphabétique. */
    List<EquipementResponse> listEquipements();
}
