-- US2 : date d'envoi du rappel au parent (null tant qu'aucun rappel n'a été envoyé).
ALTER TABLE autorisations_parentales
    ADD COLUMN date_rappel DATETIME NULL;
