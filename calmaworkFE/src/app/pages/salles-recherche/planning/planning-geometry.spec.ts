import {
  HAUTEUR_PAS_PX,
  creneauxDeLaPlage,
  dateLongue,
  debutsPossibles,
  decalerDate,
  finsPossibles,
  formatHeure,
  graduations,
  hauteurTotale,
  minutesDe,
  minutesPasseesSiAujourdhui,
  positionner,
  zonesFermees,
} from './planning-geometry';

const AFFICHAGE = { debut: '08:00', fin: '20:00' };

describe('planning-geometry', () => {
  it('minutesDe / formatHeure : aller-retour, « 24:00 » accepté', () => {
    expect(minutesDe('09:45')).toBe(585);
    expect(minutesDe('24:00')).toBe(1440);
    expect(formatHeure(585)).toBe('09:45');
    expect(() => minutesDe('9h')).toThrow();
  });

  it('positionner : 48 px par demi-heure depuis le début affiché, bornage et hors affichage', () => {
    expect(positionner({ debut: '08:00', fin: '08:30' }, AFFICHAGE)).toEqual({ top: 0, height: HAUTEUR_PAS_PX });
    expect(positionner({ debut: '10:00', fin: '12:00' }, AFFICHAGE)).toEqual({ top: 192, height: 192 });
    expect(positionner({ debut: '09:45', fin: '10:00' }, AFFICHAGE)).toEqual({ top: 168, height: 24 });
    // Débordement avant l'ouverture affichée : coupé à 08:00
    expect(positionner({ debut: '07:00', fin: '08:30' }, AFFICHAGE)).toEqual({ top: 0, height: 48 });
    expect(positionner({ debut: '06:00', fin: '07:30' }, AFFICHAGE)).toBeNull();
    expect(hauteurTotale(AFFICHAGE)).toBe(24 * HAUTEUR_PAS_PX);
  });

  it('graduations : toutes les 30 min, repères à l’heure pleine, alignées même si l’ouverture ne l’est pas', () => {
    const g = graduations({ debut: '08:00', fin: '10:00' });
    expect(g.map((x) => x.libelle)).toEqual(['08:00', '08:30', '09:00', '09:30']);
    expect(g.map((x) => x.heurePleine)).toEqual([true, false, true, false]);
    expect(g[1].top).toBe(48);
    expect(graduations({ debut: '08:15', fin: '09:00' }).map((x) => x.libelle)).toEqual(['08:30']);
  });

  it('zonesFermees : avant l’ouverture et après la fermeture du type', () => {
    expect(zonesFermees('09:00', '18:00', AFFICHAGE)).toEqual([
      { debut: '08:00', fin: '09:00' },
      { debut: '18:00', fin: '20:00' },
    ]);
    expect(zonesFermees('08:00', '20:00', AFFICHAGE)).toEqual([]);
  });

  it('creneauxDeLaPlage / débuts : pas de 30 min depuis le début de la plage, reliquat < 30 min ignoré', () => {
    expect(creneauxDeLaPlage({ debut: '12:15', fin: '13:30' })).toEqual([
      { debut: '12:15', fin: '12:45' },
      { debut: '12:45', fin: '13:15' },
    ]);
    expect(debutsPossibles({ debut: '08:00', fin: '10:00' }, null)).toEqual(['08:00', '08:30', '09:00', '09:30']);
    // Aujourd'hui à 08:40 : les débuts passés disparaissent
    expect(debutsPossibles({ debut: '08:00', fin: '10:00' }, 520)).toEqual(['09:00', '09:30']);
  });

  it('finsPossibles : bornées par la fin de la plage et la durée maximale', () => {
    expect(finsPossibles('10:00', { debut: '10:00', fin: '11:30' }, 240)).toEqual(['10:30', '11:00', '11:30']);
    expect(finsPossibles('10:00', { debut: '10:00', fin: '20:00' }, 90)).toEqual(['10:30', '11:00', '11:30']);
  });

  it('dates : aujourd’hui détecté, décalage de jour, libellé long en français', () => {
    const maintenant = new Date(2026, 11, 3, 10, 7);
    expect(minutesPasseesSiAujourdhui('2026-12-03', maintenant)).toBe(607);
    expect(minutesPasseesSiAujourdhui('2026-12-04', maintenant)).toBeNull();
    expect(decalerDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(decalerDate('2026-03-01', -1)).toBe('2026-02-28');
    expect(dateLongue('2026-12-03')).toBe('jeudi 3 décembre 2026');
  });
});
