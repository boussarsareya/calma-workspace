package calmaworkBE.exception;

import calmaworkBE.dto.ApiError.FieldError;

import java.util.List;

/** 400. Règle métier non respectée (au-delà de la validation champ par champ), avec les erreurs par champ. */
public class BusinessValidationException extends RuntimeException {

    private final transient List<FieldError> fieldErrors;

    public BusinessValidationException(List<FieldError> fieldErrors) {
        super("Des champs sont invalides");
        this.fieldErrors = List.copyOf(fieldErrors);
    }

    public BusinessValidationException(String field, String message) {
        this(List.of(new FieldError(field, message)));
    }

    public List<FieldError> getFieldErrors() {
        return fieldErrors;
    }
}
