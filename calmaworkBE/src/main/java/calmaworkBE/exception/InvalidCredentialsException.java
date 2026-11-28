package calmaworkBE.exception;

/** 401. Message volontairement identique pour email inconnu et mot de passe incorrect. */
public class InvalidCredentialsException extends RuntimeException {

    public static final String GENERIC_MESSAGE = "Email ou mot de passe incorrect";

    public InvalidCredentialsException() {
        super(GENERIC_MESSAGE);
    }

    public InvalidCredentialsException(String message) {
        super(message);
    }
}
