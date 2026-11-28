-- US03 : un agent (ou le gérant) n'a pas de profil ; un compte peut être désactivé.
-- Les comptes existants restent valides : leur profil est conservé et ils deviennent actifs.
ALTER TABLE users MODIFY COLUMN profil VARCHAR(30) NULL;
ALTER TABLE users ADD COLUMN actif BIT(1) NOT NULL DEFAULT 1;
