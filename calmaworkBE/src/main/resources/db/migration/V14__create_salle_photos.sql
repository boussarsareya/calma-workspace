CREATE TABLE salle_photos (
    id               BIGINT       NOT NULL AUTO_INCREMENT,
    salle_id         BIGINT       NOT NULL,
    chemin_stockage  VARCHAR(100) NOT NULL,
    nom_fichier      VARCHAR(255) NOT NULL,
    type_mime        VARCHAR(30)  NOT NULL,
    taille_octets    BIGINT       NOT NULL,
    empreinte_sha256 CHAR(64)     NOT NULL,
    photo_principale BIT(1)       NOT NULL DEFAULT 0,
    ordre_affichage  INT          NOT NULL,
    date_ajout       DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_salle_photos_salle_hash UNIQUE (salle_id, empreinte_sha256),
    CONSTRAINT fk_salle_photos_salle FOREIGN KEY (salle_id) REFERENCES salles (id) ON DELETE CASCADE
);
