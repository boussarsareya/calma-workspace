package calmaworkBE.exception;

/** 409. Deux salles ne peuvent pas porter le même nom (casse ignorée). */
public class SalleNomAlreadyUsedException extends RuntimeException {

    public SalleNomAlreadyUsedException(String nom) {
        super("Une salle existe déjà avec le nom « " + nom + " »");
    }
}
