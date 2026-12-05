-- US14 : tarifs horaire et journalier, un par type de salle. Un type sans ligne n'a pas encore de tarif.
-- 3 décimales : le dinar tunisien compte 1000 millimes.
CREATE TABLE tarifs (
    id               BIGINT         NOT NULL AUTO_INCREMENT,
    type_salle       VARCHAR(40)    NOT NULL,
    tarif_horaire    DECIMAL(10, 3) NOT NULL,
    tarif_journalier DECIMAL(10, 3) NOT NULL,
    devise           VARCHAR(3)     NOT NULL DEFAULT 'TND',
    updated_at       DATETIME(6)    NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_tarifs_type_salle UNIQUE (type_salle)
);
