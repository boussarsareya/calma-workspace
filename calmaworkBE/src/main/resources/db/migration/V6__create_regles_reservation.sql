-- US06 : règles de réservation, une par type de salle. Un type sans ligne utilise les valeurs par défaut du code.
CREATE TABLE regles_reservation (
    id                      BIGINT      NOT NULL AUTO_INCREMENT,
    type_salle              VARCHAR(40) NOT NULL,
    heure_ouverture         TIME        NOT NULL,
    heure_fermeture         TIME        NOT NULL,
    duree_max_minutes       INT         NOT NULL,
    temps_battement_minutes INT         NOT NULL,
    updated_at              DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_regles_reservation_type UNIQUE (type_salle)
);
