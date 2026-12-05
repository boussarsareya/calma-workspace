import {
  SalleDisponibilite,
  alternatives,
  correspond,
  estLibre,
  prixEstime,
  prochaineDisponibilite,
  sallesProches,
  segments,
  trier,
} from './room-finder.models';

const h = (heure: number, minute = 0) => heure * 60 + minute;

function dispo(id: number, capacite: number, patch: Partial<SalleDisponibilite> = {}, equipements: string[] = ['Wi-Fi']): SalleDisponibilite {
  return {
    salle: {
      id, nom: `Salle ${id}`, capacite, type: 'SALLE_REUNION', typeLibelle: 'Salle de réunion',
      equipements: equipements.map((nom, i) => ({ id: i, nom })), actif: true, dateCreation: '', photos: [],
    },
    regles: { heureOuverture: '08:00', heureFermeture: '20:00', dureeMaxMinutes: 240, tempsBattementMinutes: 15, pasMinutes: 30 },
    occupations: [{ heureDebut: '10:00', heureFin: '11:00' }],
    plagesLibres: [{ heureDebut: '08:00', heureFin: '09:45' }, { heureDebut: '11:15', heureFin: '20:00' }],
    tarif: { typeSalle: 'SALLE_REUNION', typeLibelle: '', tarifHoraire: 10, tarifJournalier: 50, devise: 'TND', configure: true, updatedAt: null },
    ...patch,
  };
}

describe('room-finder : logique de recherche (US08)', () => {
  it('segments : libre / occupé / indisponible (battement, fermeture) couvrent toute la frise', () => {
    const s = segments(dispo(1, 8, { regles: { ...dispo(1, 8).regles, heureFermeture: '19:00' }, plagesLibres: [{ heureDebut: '08:00', heureFin: '09:45' }, { heureDebut: '11:15', heureFin: '19:00' }] }), h(8), h(20));
    expect(s.map((x) => [x.etat, x.debut, x.fin])).toEqual([
      ['libre', h(8), h(9, 45)],
      ['indisponible', h(9, 45), h(10)], // battement
      ['occupe', h(10), h(11)],
      ['indisponible', h(11), h(11, 15)], // battement
      ['libre', h(11, 15), h(19)],
      ['indisponible', h(19), h(20)], // fermée
    ]);
  });

  it('estLibre : dans une plage libre et sans dépasser la durée maximale', () => {
    const d = dispo(1, 8);
    expect(estLibre(d, { debut: h(8), fin: h(9) })).toBe(true);
    expect(estLibre(d, { debut: h(9), fin: h(10) })).toBe(false); // déborde sur le battement
    expect(estLibre(d, { debut: h(11, 30), fin: h(16) })).toBe(false); // 4 h 30 > 4 h
  });

  it('correspond : capacité suffisante, type et équipements choisis (casse et accents ignorés)', () => {
    const d = dispo(1, 8, {}, ['Wi-Fi', 'Écran']);
    expect(correspond(d, { participants: 8, types: [], equipements: [] })).toBe(true);
    expect(correspond(d, { participants: 9, types: [], equipements: [] })).toBe(false);
    expect(correspond(d, { participants: 1, types: ['SALLE_INDIVIDUELLE'], equipements: [] })).toBe(false);
    expect(correspond(d, { participants: 1, types: [], equipements: ['ecran'] })).toBe(true);
    expect(correspond(d, { participants: 1, types: [], equipements: ['Projecteur'] })).toBe(false);
  });

  it('prix estimé avec le tarif le plus avantageux ; null sans tarif', () => {
    expect(prixEstime(dispo(1, 8), 90)).toBe(15);
    expect(prixEstime(dispo(1, 8), 360)).toBe(50);
    expect(prixEstime(dispo(1, 8, { tarif: null }), 60)).toBeNull();
  });

  it('tri par pertinence : la salle la plus ajustée au groupe, puis la moins chère', () => {
    const grande = dispo(1, 20);
    const ajustee = dispo(2, 6);
    const ajusteeChere = dispo(3, 6, { tarif: { ...dispo(3, 6).tarif!, tarifHoraire: 30, tarifJournalier: 100 } });
    expect(trier([grande, ajusteeChere, ajustee], 'pertinence', 5, 60).map((d) => d.salle.id)).toEqual([2, 3, 1]);
    expect(trier([grande, ajustee], 'capacite', 1, 60).map((d) => d.salle.id)).toEqual([2, 1]);
  });

  it('alternatives : créneaux de même durée les plus proches ; prochaine disponibilité', () => {
    const d = dispo(1, 8);
    const sel = { debut: h(10), fin: h(11) };
    expect(alternatives([d], sel).map((a) => [a.selection.debut, a.selection.fin])).toEqual([
      [h(11, 15), h(12, 15)],
      [h(8, 45), h(9, 45)],
    ]);
    expect(prochaineDisponibilite([d], sel)?.selection.debut).toBe(h(11, 15));
  });

  it('salles proches : libres sur le créneau mais écartées par le type ou les équipements', () => {
    const avecProjecteur = dispo(1, 4, {}, ['Projecteur']);
    const sansProjecteur = dispo(2, 10);
    const proches = sallesProches([avecProjecteur, sansProjecteur], { participants: 2, types: [], equipements: ['Projecteur'] }, { debut: h(12), fin: h(13) });
    expect(proches.map((d) => d.salle.id)).toEqual([2]);
  });
});
