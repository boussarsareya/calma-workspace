package calmaworkBE.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Format d'erreur unique de l'API.
 * {@code fieldErrors} est une liste vide quand l'erreur n'est pas liée à des champs.
 */
public record ApiError(
        LocalDateTime timestamp,
        int status,
        String error,
        String message,
        String path,
        List<FieldError> fieldErrors
) {

    public record FieldError(String field, String message) {
    }
}
