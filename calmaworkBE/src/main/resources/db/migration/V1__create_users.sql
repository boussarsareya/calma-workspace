-- Schéma initial (US01/US02). Une base existante créée par Hibernate est "baselinée" à cette version :
-- ce script ne s'exécute alors que sur une base vide.
CREATE TABLE users (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    nom           VARCHAR(100) NOT NULL,
    prenom        VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL,
    mot_de_passe  VARCHAR(100) NOT NULL,
    profil        VARCHAR(30)  NOT NULL,
    role          VARCHAR(30)  NOT NULL,
    date_creation DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email)
);
