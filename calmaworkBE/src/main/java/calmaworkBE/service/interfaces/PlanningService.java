package calmaworkBE.service.interfaces;

import calmaworkBE.dto.SallePlanningResponse;

import java.time.LocalDate;
import java.util.List;

public interface PlanningService {

    /**
     * US18 : planning du jour — toutes les salles actives avec leurs créneaux CONFIRMEE
     * pour la date demandée, triés chronologiquement.
     */
    List<SallePlanningResponse> planningDuJour(LocalDate date);
}
