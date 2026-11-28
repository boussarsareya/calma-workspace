package calmaworkBE.security;

/** Token non fiable : mal formé, signature invalide, expiré ou aux claims inattendus. */
public class InvalidTokenException extends RuntimeException {

    public InvalidTokenException(String message) {
        super(message);
    }

    public InvalidTokenException(String message, Throwable cause) {
        super(message, cause);
    }
}
