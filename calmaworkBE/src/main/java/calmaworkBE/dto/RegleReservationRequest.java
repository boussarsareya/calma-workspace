package calmaworkBE.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/**
 * Corps de PUT /api/regles-reservation/{typeSalle} (US06). Les heures sont au format « HH:mm ».
 * Les règles croisées (ouverture < fermeture, durée max <= amplitude) sont vérifiées par le service.
 */
public record RegleReservationRequest(
        @NotBlank(message = "L'heure d'ouverture est obligatoire")
        @Pattern(regexp = HEURE_REGEX, message = "L'heure d'ouverture doit être au format HH:mm")
        String heureOuverture,

        @NotBlank(message = "L'heure de fermeture est obligatoire")
        @Pattern(regexp = HEURE_REGEX, message = "L'heure de fermeture doit être au format HH:mm")
        String heureFermeture,

        @NotNull(message = "La durée maximale est obligatoire")
        @Min(value = 1, message = "La durée maximale doit être supérieure à 0")
        @Max(value = 1440, message = "La durée maximale ne peut pas dépasser 24 h")
        Integer dureeMaxMinutes,

        @NotNull(message = "Le temps de battement est obligatoire")
        @Min(value = 0, message = "Le temps de battement ne peut pas être négatif")
        @Max(value = 1440, message = "Le temps de battement ne peut pas dépasser 24 h")
        Integer tempsBattementMinutes
) {
    public static final String HEURE_REGEX = "^([01]\\d|2[0-3]):[0-5]\\d$";
}
