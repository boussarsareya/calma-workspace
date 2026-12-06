package calmaworkBE.entities.enums;

/** Mode de règlement d'une réservation (US16). */
public enum ModePaiement {
    ESPECES,
    CARTE,
    /** Paiements en ligne historiques, conservés dans les reçus après retrait de leur passerelle. */
    EN_LIGNE
}
