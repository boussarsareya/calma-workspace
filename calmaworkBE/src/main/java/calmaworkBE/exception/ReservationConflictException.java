package calmaworkBE.exception;

/** 409. Le créneau demandé chevauche une réservation existante, temps de battement compris (US09). */
public class ReservationConflictException extends RuntimeException {

    public ReservationConflictException(String message) {
        super(message);
    }
}
