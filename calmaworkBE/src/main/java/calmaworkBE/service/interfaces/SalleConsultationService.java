package calmaworkBE.service.interfaces;

import calmaworkBE.dto.SalleDetailResponse;
import calmaworkBE.dto.SalleResponse;

import java.util.List;

/**
 * Consultation des salles par tout utilisateur connecté (US07). Seules les salles actives sont proposées :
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
}
