-- US09 : réservation d'une salle par un inscrit.
-- Le créneau reste stocké dans date_debut / date_fin (date + heure, même journée), déjà utilisés par le tableau de bord.
-- user_id est nullable uniquement pour les lignes antérieures à US09 ; toute nouvelle réservation a un réservant.
ALTER TABLE reservations ADD COLUMN user_id BIGINT NULL;
ALTER TABLE reservations ADD COLUMN type_reservation VARCHAR(20) NOT NULL DEFAULT 'INDIVIDUELLE';
ALTER TABLE reservations ADD COLUMN nombre_participants INT NOT NULL DEFAULT 1;
ALTER TABLE reservations ADD COLUMN statut VARCHAR(20) NOT NULL DEFAULT 'CONFIRMEE';
ALTER TABLE reservations ADD COLUMN statut_paiement VARCHAR(20) NOT NULL DEFAULT 'EN_ATTENTE';
-- Montant calculé par la tarification (US15) ; 3 décimales pour le dinar tunisien.
ALTER TABLE reservations ADD COLUMN montant_total DECIMAL(10, 3) NULL;

ALTER TABLE reservations ADD CONSTRAINT fk_reservations_user FOREIGN KEY (user_id) REFERENCES users (id);

-- Recherche de chevauchement : réservations d'une salle autour d'un créneau.
CREATE INDEX idx_reservations_salle_creneau ON reservations (salle_id, date_debut, date_fin);
