package calmaworkBE.mapper;

import calmaworkBE.dto.EquipementResponse;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.dto.SallePhotoResponse;
import calmaworkBE.entities.Equipement;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.SallePhoto;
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
                salle.getDateCreation(),
                salle.getPhotos().stream()
                        .sorted(Comparator.comparingInt(SallePhoto::getOrdreAffichage).thenComparing(SallePhoto::getId))
                        .map(this::toResponse)
                        .toList());
    }

    public SalleResponse toResponse(Salle salle, java.util.List<SallePhoto> photos) {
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
                salle.getDateCreation(),
                photos.stream()
                        .sorted(Comparator.comparingInt(SallePhoto::getOrdreAffichage).thenComparing(SallePhoto::getId))
                        .map(this::toResponse)
                        .toList());
    }

    public SallePhotoResponse toResponse(SallePhoto photo) {
        Long salleId = photo.getSalle().getId();
        return new SallePhotoResponse(photo.getId(), salleId,
                "/api/salles/" + salleId + "/photos/" + photo.getId() + "/content",
                photo.getNomFichier(), photo.getTypeMime(), photo.getTailleOctets(), photo.isPrincipale(),
                photo.getOrdreAffichage(), photo.getDateAjout());
    }

    public EquipementResponse toResponse(Equipement equipement) {
        return new EquipementResponse(equipement.getId(), equipement.getNom());
    }

    /** Supprime les espaces superflus : « Salle   Atlas » -> « Salle Atlas ». */
    public static String normalizeNom(String nom) {
        return nom == null ? null : nom.trim().replaceAll("\\s+", " ");
    }
}
