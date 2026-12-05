-- US04 : salles et catalogue d'équipements (relation plusieurs-à-plusieurs).
CREATE TABLE equipements (
    id  BIGINT       NOT NULL AUTO_INCREMENT,
    nom VARCHAR(100) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_equipements_nom UNIQUE (nom)
);

CREATE TABLE salles (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    nom           VARCHAR(100) NOT NULL,
    capacite      INT          NOT NULL,
    type          VARCHAR(40)  NOT NULL,
    actif         BIT(1)       NOT NULL DEFAULT 1,
    date_creation DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_salles_nom UNIQUE (nom)
);

CREATE TABLE salle_equipements (
    salle_id      BIGINT NOT NULL,
    equipement_id BIGINT NOT NULL,
    PRIMARY KEY (salle_id, equipement_id),
    CONSTRAINT fk_salle_equipements_salle FOREIGN KEY (salle_id) REFERENCES salles (id) ON DELETE CASCADE,
    CONSTRAINT fk_salle_equipements_equipement FOREIGN KEY (equipement_id) REFERENCES equipements (id)
);

-- Catalogue initial (le gérant peut en ajouter d'autres depuis le formulaire)
INSERT INTO equipements (nom) VALUES
    ('Wi-Fi'), ('Projecteur'), ('Écran'), ('Tableau blanc'), ('Visioconférence'), ('Climatisation');
