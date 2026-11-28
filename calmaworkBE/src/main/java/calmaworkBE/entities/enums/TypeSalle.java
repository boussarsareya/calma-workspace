package calmaworkBE.entities.enums;

/**
 * Types de salle. Les clés (noms de l'enum) sont stables : elles sont référencées par les règles de réservation
 * (US06) et le seront par les tarifs. Ne jamais s'appuyer sur le libellé, qui peut évoluer.
 */
public enum TypeSalle {
    SALLE_INDIVIDUELLE("Salle individuelle"),
    SALLE_REVISION("Salle de révision"),
    SALLE_REUNION("Salle de réunion"),
    SALLE_FORMATION_GROUPE("Salle de formation de groupe");

    private final String libelle;

    TypeSalle(String libelle) {
        this.libelle = libelle;
    }

    public String getLibelle() {
        return libelle;
    }
}
