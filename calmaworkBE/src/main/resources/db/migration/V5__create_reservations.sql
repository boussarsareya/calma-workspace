-- US05 : socle de la table des réservations, nécessaire pour contrôler la suppression d'une salle.
-- Pas de ON DELETE CASCADE : une salle ayant des réservations ne peut pas être supprimée (désactivation à la place).
-- Les US de réservation compléteront cette table (réservant, statut...).
CREATE TABLE reservations (
    id            BIGINT      NOT NULL AUTO_INCREMENT,
    salle_id      BIGINT      NOT NULL,
    date_debut    DATETIME(6) NOT NULL,
    date_fin      DATETIME(6) NOT NULL,
    date_creation DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_reservations_salle FOREIGN KEY (salle_id) REFERENCES salles (id)
);
