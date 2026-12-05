-- V10 : table des paiements Konnect en attente de confirmation
-- Le mode KONNECT est stocké en VARCHAR(10) dans paiements.mode_paiement (7 chars, OK)

CREATE TABLE konnect_pending_paiements (
    id                   BIGINT       AUTO_INCREMENT PRIMARY KEY,
    reservation_id       BIGINT       NOT NULL,
    agent_email          VARCHAR(255) NOT NULL,
    montant              DECIMAL(10, 3) NOT NULL,
    konnect_payment_ref  VARCHAR(100) NOT NULL,
    konnect_payment_url  VARCHAR(500) NOT NULL,
    statut               VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    created_at           DATETIME     NOT NULL,
    updated_at           DATETIME,
    CONSTRAINT uq_konnect_payment_ref  UNIQUE  (konnect_payment_ref),
    CONSTRAINT fk_konnect_reservation  FOREIGN KEY (reservation_id)
        REFERENCES reservations (id) ON DELETE CASCADE
);
