package tn.isims.calma.auth;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {
	@ExceptionHandler(EmailAlreadyUsedException.class)
	public ResponseEntity<ApiError> handleDuplicateEmail(EmailAlreadyUsedException exception) {
		return ResponseEntity.status(HttpStatus.CONFLICT).body(new ApiError(exception.getMessage(), Map.of()));
	}

	@ExceptionHandler(RegistrationException.class)
	public ResponseEntity<ApiError> handleRegistration(RegistrationException exception) {
		return ResponseEntity.badRequest().body(new ApiError(exception.getMessage(), Map.of()));
	}

	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException exception) {
		Map<String, String> errors = new LinkedHashMap<>();
		exception.getBindingResult().getFieldErrors()
				.forEach(error -> errors.putIfAbsent(error.getField(), error.getDefaultMessage()));
		return ResponseEntity.badRequest().body(new ApiError("Les données fournies sont invalides", errors));
	}

	@ExceptionHandler(HttpMessageNotReadableException.class)
	public ResponseEntity<ApiError> handleUnreadableBody() {
		return ResponseEntity.badRequest()
				.body(new ApiError("Le corps de la requête est invalide ou contient un profil inconnu", Map.of()));
	}
}