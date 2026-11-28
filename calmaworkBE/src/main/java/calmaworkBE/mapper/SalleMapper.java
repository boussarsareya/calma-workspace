package calmaworkBE.mapper;

import calmaworkBE.dto.EquipementResponse;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.entities.Equipement;
import calmaworkBE.entities.Salle;
import org.springframework.stereotype.Component;

import java.util.Comparator;

@Component
public class SalleMapper {

    public SalleResponse toResponse(Salle salle) {
        return new SalleResponse(
                salle.getId(),
                salle.getNom(),
                salle.getCapacite(),
                salle.getType(),
                salle.getType().getLibelle(),
                salle.getEquipements().stream()
                        .sorted(Comparator.comparing(Equipement::getNom, String.CASE_INSENSITIVE_ORDER))
                        .map(this::toResponse)
                        .toList(),
                salle.isActif(),
                salle.getDateCreation());
    }

    public EquipementResponse toResponse(Equipement equipement) {
        return new EquipementResponse(equipement.getId(), equipement.getNom());
    }

    /** Supprime les espaces superflus : « Salle   Atlas » -> « Salle Atlas ». */
    public static String normalizeNom(String nom) {
        return nom == null ? null : nom.trim().replaceAll("\\s+", " ");
    }
}
