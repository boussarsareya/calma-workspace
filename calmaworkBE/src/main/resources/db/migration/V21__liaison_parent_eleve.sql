-- Liaison élève -> parent : e-mail du parent saisi à l'inscription, et invitations à créer le compte parent.
ALTER TABLE users ADD COLUMN email_parent VARCHAR(150) NULL;

CREATE TABLE parent_invitations (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    token         VARCHAR(36)  NOT NULL,
    email_parent  VARCHAR(150) NOT NULL,
    eleve_id      BIGINT       NOT NULL,
    expiration    DATETIME(6)  NOT NULL,
    utilisee_le   DATETIME(6)  NULL,
    date_creation DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_parent_invitations_token UNIQUE (token),
    CONSTRAINT fk_parent_invitations_eleve FOREIGN KEY (eleve_id) REFERENCES users (id)
);
CREATE INDEX idx_parent_invitations_email ON parent_invitations (email_parent);
