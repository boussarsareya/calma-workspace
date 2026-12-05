package calmaworkBE.exception;

/** Lien d'autorisation parentale expiré (410 Gone). */
public class TokenExpireException extends RuntimeException {
    public TokenExpireException(String message) {
        super(message);
    }
}
