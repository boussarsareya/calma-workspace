-- US16 : enregistrement d'un paiement par l'agent de paiement.
-- reference_recu : format "REC-YYYY-NNNN" généré dans le service après insertion.
CREATE TABLE paiements (
    id              BIGINT         NOT NULL AUTO_INCREMENT,
    reservation_id  BIGINT         NOT NULL,
    agent_id        BIGINT         NOT NULL,
    montant         DECIMAL(10, 3) NOT NULL,
    mode_paiement   VARCHAR(10)    NOT NULL,
    date_paiement   DATETIME(6)    NOT NULL,
    reference_recu  VARCHAR(20)    NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_paiements_reservation UNIQUE (reservation_id),
    CONSTRAINT uk_paiements_reference   UNIQUE (reference_recu),
    CONSTRAINT fk_paiements_reservation FOREIGN KEY (reservation_id) REFERENCES reservations (id),
    CONSTRAINT fk_paiements_agent       FOREIGN KEY (agent_id)       REFERENCES users (id)
);
