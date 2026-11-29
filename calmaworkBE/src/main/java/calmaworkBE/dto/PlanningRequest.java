package calmaworkBE.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * Critères du planning du jour (US08, calendrier des disponibilités), en paramètres d'URL :
 * {@code ?date=2026-12-03&nombrePersonnes=4&type=SALLE_REUNION} ; nombrePersonnes et type sont facultatifs.
 * Champs reçus en texte pour des messages par champ en français, comme {@link RechercheDisponibiliteRequest}.
 */
public record PlanningRequest(

        @NotBlank(message = "La date est obligatoire")
        @Pattern(regexp = "\\d{4}-\\d{2}-\\d{2}", message = "La date doit être au format AAAA-MM-JJ")
        String date,

        @Pattern(regexp = "[1-9]\\d{0,3}", message = "Le nombre de personnes doit être un entier entre 1 et 9999")
        String nombrePersonnes,

        String type
) {
}
