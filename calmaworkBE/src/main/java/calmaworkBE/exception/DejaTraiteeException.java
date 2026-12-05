package calmaworkBE.exception;

/** 409 : tentative de décision sur une autorisation déjà approuvée ou refusée. */
public class DejaTraiteeException extends RuntimeException {
    public DejaTraiteeException(String message) {
        super(message);
    }
}
