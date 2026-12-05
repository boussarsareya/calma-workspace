package calmaworkBE.dto;

import calmaworkBE.entities.enums.TypeSalle;

import java.util.List;

/** US18 : une salle avec ses créneaux réservés du jour (liste vide si aucune réservation). */
public record SallePlanningResponse(
        Long salleId,
        String salleNom,
        TypeSalle salleType,
        String salleTypeLibelle,
        int capacite,
        List<PlanningCreneauResponse> creneaux
) {}
