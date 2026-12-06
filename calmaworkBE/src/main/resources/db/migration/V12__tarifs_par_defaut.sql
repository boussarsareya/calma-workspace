-- US14/US15 : tarifs initiaux par type de salle, modifiables ensuite par le gérant (Tarification).
-- INSERT IGNORE : un tarif déjà défini par le gérant n'est jamais écrasé.
INSERT IGNORE INTO tarifs (type_salle, tarif_horaire, tarif_journalier, devise, updated_at) VALUES
    ('SALLE_INDIVIDUELLE',     5.000,  30.000, 'TND', NOW(6)),
    ('SALLE_REVISION',         8.000,  50.000, 'TND', NOW(6)),
    ('SALLE_REUNION',         20.000, 120.000, 'TND', NOW(6)),
    ('SALLE_FORMATION_GROUPE', 30.000, 180.000, 'TND', NOW(6));
