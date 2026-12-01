package calmaworkBE.dto;

import calmaworkBE.entities.enums.TypeSalle;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Corps de POST /api/gerant/salles (US04) et de PUT /api/gerant/salles/{id} (US05).
 * En modification, la liste d'équipements remplace intégralement l'ancienne.
 *
 * @param equipementIds       équipements existants du catalogue (null = aucun)
 * @param nouveauxEquipements noms d'équipements à créer à la volée, réutilisés s'ils existent déjà (casse ignorée)
 */
public record SalleRequest(
        @NotBlank(message = "Le nom de la salle est obligatoire")
        @Size(max = 100, message = "Le nom ne doit pas dépasser 100 caractères")
        String nom,

        @NotNull(message = "La capacité est obligatoire")
        @Min(value = 1, message = "La capacité doit être supérieure ou égale à 1")
        @Max(value = 1000, message = "La capacité ne doit pas dépasser 1000 personnes")
        Integer capacite,

        @NotNull(message = "Le type de salle est obligatoire")
        TypeSalle type,

        List<@NotNull(message = "Identifiant d'équipement manquant") Long> equipementIds,

        List<@NotBlank(message = "Le nom d'un équipement ne peut pas être vide")
             @Size(max = 100, message = "Le nom d'un équipement ne doit pas dépasser 100 caractères") String> nouveauxEquipements
) {
}
