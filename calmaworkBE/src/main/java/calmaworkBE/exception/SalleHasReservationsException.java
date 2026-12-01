package calmaworkBE.exception;

/** 409. Suppression refusée : la salle a des réservations ; la désactiver à la place. */
public class SalleHasReservationsException extends RuntimeException {

    public SalleHasReservationsException(String nom, long nbReservations) {
        super(nbReservations > 0
                ? "Impossible de supprimer la salle « %s » : %d réservation(s) y sont liées. Désactivez-la plutôt : elle restera en base mais ne sera plus proposée à la réservation."
                        .formatted(nom, nbReservations)
                : "Impossible de supprimer la salle « %s » : des réservations y sont liées. Désactivez-la plutôt : elle restera en base mais ne sera plus proposée à la réservation."
                        .formatted(nom));
    }
}
