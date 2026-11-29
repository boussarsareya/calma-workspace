package calmaworkBE.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * Critères de recherche de salles disponibles (US08), en paramètres d'URL :
 * {@code ?date=2026-12-03&heureDebut=09:00&heureFin=11:00&nombrePersonnes=4}.
 * <p>
 * Champs reçus en texte pour renvoyer des messages par champ en français (une erreur de conversion Spring serait
 * technique). La cohérence (date réelle, fin après début, créneau non passé) est vérifiée par le service.
 */
public record RechercheDisponibiliteRequest(

        @NotBlank(message = "La date est obligatoire")
        @Pattern(regexp = "\\d{4}-\\d{2}-\\d{2}", message = "La date doit être au format AAAA-MM-JJ")
        String date,

        @NotBlank(message = "L'heure de début est obligatoire")
        @Pattern(regexp = "([01]\\d|2[0-3]):[0-5]\\d", message = "L'heure de début doit être au format HH:mm")
        String heureDebut,

        @NotBlank(message = "L'heure de fin est obligatoire")
        @Pattern(regexp = "([01]\\d|2[0-3]):[0-5]\\d", message = "L'heure de fin doit être au format HH:mm")
        String heureFin,

        @NotBlank(message = "Le nombre de personnes est obligatoire")
        @Pattern(regexp = "[1-9]\\d{0,3}", message = "Le nombre de personnes doit être un entier entre 1 et 9999")
        String nombrePersonnes
) {
}
