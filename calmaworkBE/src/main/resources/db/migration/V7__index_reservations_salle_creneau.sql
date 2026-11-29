-- US08 (CW123-51) : recherche de disponibilités. Les réservations qui chevauchent un créneau sont lues en une requête
-- filtrée sur la salle et la plage horaire : cet index évite un parcours complet de la table.
CREATE INDEX idx_reservations_salle_creneau ON reservations (salle_id, date_debut, date_fin);
