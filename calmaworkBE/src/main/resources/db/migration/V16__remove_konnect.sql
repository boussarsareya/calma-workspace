UPDATE paiements
SET mode_paiement = 'EN_LIGNE'
WHERE mode_paiement = 'KONNECT';

DROP TABLE IF EXISTS konnect_pending_paiements;
