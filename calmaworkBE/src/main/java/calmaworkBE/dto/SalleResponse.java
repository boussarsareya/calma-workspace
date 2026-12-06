package calmaworkBE.dto;

import calmaworkBE.entities.enums.TypeSalle;

import java.time.LocalDateTime;
import java.util.List;

/** Représentation d'une salle ; {@code typeLibelle} est le libellé d'affichage du type. */
public record SalleResponse(
        Long id,
        String nom,
        int capacite,
        TypeSalle type,
        String typeLibelle,
        List<EquipementResponse> equipements,
        boolean actif,
        LocalDateTime dateCreation,
        List<SallePhotoResponse> photos
) {
}
