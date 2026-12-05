-- US2 : Autorisation parentale pour les réservations des élèves du secondaire.
-- Pas de compte parent : l'autorisation passe par un jeton UUID envoyé par e-mail.

ALTER TABLE reservations
    MODIFY COLUMN statut VARCHAR(30) NOT NULL DEFAULT 'CONFIRMEE';

CREATE TABLE autorisations_parentales (
    id               BIGINT       NOT NULL AUTO_INCREMENT,
    email_parent     VARCHAR(150) NOT NULL,
    token            VARCHAR(36)  NOT NULL,
    token_expiration DATETIME     NOT NULL,
    reservation_id   BIGINT       NOT NULL,
    statut           VARCHAR(30)  NOT NULL DEFAULT 'EN_ATTENTE',
    commentaire      VARCHAR(500),
    date_creation    DATETIME     NOT NULL,
    date_decision    DATETIME,

    PRIMARY KEY (id),
    CONSTRAINT uk_autorisations_token       UNIQUE (token),
    CONSTRAINT uk_autorisations_reservation UNIQUE (reservation_id),
    CONSTRAINT fk_autorisations_reservation
        FOREIGN KEY (reservation_id) REFERENCES reservations (id)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4;
