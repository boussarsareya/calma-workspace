import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { DisponibilitesJour, SalleDisponibilite } from '../../models/room-finder.models';
import { API_BASE_URL } from '../../services/auth.service';
import { Reserver } from './reserver';

const pad = (n: number) => String(n).padStart(2, '0');
const d = new Date();
d.setDate(d.getDate() + 3);
const JOUR = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function salle(id: number, nom: string, capacite: number, type: SalleDisponibilite['salle']['type'], equipements: string[], libres: [string, string][], tarif = 10): SalleDisponibilite {
  return {
    salle: { id, nom, capacite, type, typeLibelle: type, equipements: equipements.map((n, i) => ({ id: i, nom: n })), actif: true, dateCreation: '', photos: [] },
    regles: { heureOuverture: '08:00', heureFermeture: '20:00', dureeMaxMinutes: 240, tempsBattementMinutes: 15, pasMinutes: 30 },
    occupations: [],
    plagesLibres: libres.map(([a, b]) => ({ heureDebut: a, heureFin: b })),
    tarif: { typeSalle: type, typeLibelle: '', tarifHoraire: tarif, tarifJournalier: tarif * 5, devise: 'TND', configure: true, updatedAt: null },
  };
}

// À 10:00-11:00 : Cèdre (2 pl.) et Carthage (20 pl.) libres ; Atlas (8 pl.) occupée jusqu'à 11:15
const DISPO: DisponibilitesJour = {
  date: JOUR, heureMin: '08:00', heureMax: '20:00',
  salles: [
    salle(1, 'Box Cèdre', 2, 'SALLE_INDIVIDUELLE', ['Wi-Fi', 'Écran'], [['08:00', '20:00']], 4),
    salle(2, 'Salle Atlas', 8, 'SALLE_REUNION', ['Wi-Fi', 'Projecteur'], [['11:15', '20:00']], 12),
    salle(3, 'Salle Carthage', 20, 'SALLE_FORMATION_GROUPE', ['Wi-Fi', 'Projecteur'], [['08:00', '20:00']], 25),
  ],
};

describe('Reserver (recherche de salles, US08)', () => {
  let el: HTMLElement;
  let http: HttpTestingController;
  let detect: () => void;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Reserver],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(Reserver);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    detect = () => fixture.detectChanges();
    detect();
    // Date future : on choisit JOUR, créneau par défaut 10:00-11:00
    http.expectOne((r) => r.url === `${API_BASE_URL}/salles/disponibilites`).flush({ ...DISPO, date: fixture.componentInstance['date']() });
    detect();
    const date = el.querySelector<HTMLInputElement>('#f-date')!;
    date.value = JOUR;
    date.dispatchEvent(new Event('change'));
    const req = http.expectOne((r) => r.url === `${API_BASE_URL}/salles/disponibilites`);
    expect(req.request.params.get('date')).toBe(JOUR);
    req.flush(DISPO);
    detect();
  });

  afterEach(() => http.verify());

  const text = (sel: string) => el.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const select = (id: string, value: string) => {
    const s = el.querySelector<HTMLSelectElement>(`#${id}`)!;
    s.value = value;
    s.dispatchEvent(new Event('change'));
    detect();
  };
  const click = (testId: string) => {
    el.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!.click();
    detect();
  };

  it('affiche la bannière statique historique dans l’en-tête de réservation', () => {
    expect(el.querySelector('.hero__photo img')?.getAttribute('src')).toBe('images/1.JPG');
  });

  it('frise de toutes les salles, résultats libres sur le créneau, meilleur choix = la plus ajustée', () => {
    expect(el.querySelectorAll('[data-testid^="ligne-"]')).toHaveLength(3);
    expect(text('[data-testid="results-count"]')).toContain('2 salles libres de 10:00 à 11:00');
    expect(el.querySelector('[data-testid="room-2"]')).toBeNull(); // Atlas occupée
    expect(text('[data-testid="room-1"]')).toContain('Meilleur choix');
    expect(text('[data-testid="prix-1"]')).toContain('4,000 DT');
  });

  it('changer le créneau met les résultats à jour', () => {
    select('f-debut', '12:00');
    expect(text('[data-testid="results-count"]')).toContain('3 salles libres de 12:00 à 13:00');
    select('f-duree', '120');
    expect(text('[data-testid="results-count"]')).toContain('de 12:00 à 14:00 (2 h)');
  });

  it('filtres : capacité, type et équipement', () => {
    const participants = el.querySelector<HTMLInputElement>('#f-participants')!;
    participants.value = '5';
    participants.dispatchEvent(new Event('change'));
    detect();
    expect(el.querySelectorAll('[data-testid^="ligne-"]')).toHaveLength(2); // Cèdre (2 pl.) masquée
    expect(text('[data-testid="room-3"]')).toContain('Meilleur choix');

    click('equipement-Projecteur');
    click('type-SALLE_REUNION');
    expect(el.querySelectorAll('[data-testid^="ligne-"]')).toHaveLength(1);
  });

  it('aucune salle libre : suggestions (prochaine disponibilité, autres créneaux, salles hors filtres)', () => {
    click('type-SALLE_REUNION'); // seule Atlas, occupée à 10:00
    expect(text('[data-testid="results-count"]')).toContain('0 salle libre');
    expect(text('[data-testid="suggestions"]')).toContain('Aucune salle disponible sur ce créneau ?');
    expect(text('[data-testid="prochaine-dispo"]')).toContain('11:15');
    expect(text('[data-testid="salle-proche"]')).toContain('Box Cèdre');

    click('prochaine-dispo');
    expect(text('[data-testid="results-count"]')).toContain('1 salle libre de 11:15 à 12:15');
  });

  it('tri par capacité', () => {
    select('f-tri', 'capacite');
    const ids = [...el.querySelectorAll<HTMLElement>('[data-testid^="room-"]')].map((r) => r.dataset['testid']);
    expect(ids).toEqual(['room-1', 'room-3']);
  });
});
