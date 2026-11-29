package calmaworkBE.service.interfaces;

import calmaworkBE.dto.DashboardResponse;

/** Statistiques du tableau de bord du gérant. */
public interface DashboardService {

    /**
     * @param periode "7J" (7 jours), "30J" (30 jours) ou "3M" (13 semaines)
     * @throws calmaworkBE.exception.BusinessValidationException si la période est inconnue
     */
    DashboardResponse getDashboard(String periode);
}
