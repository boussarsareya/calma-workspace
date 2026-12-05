import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Salle } from '../../models/salle.models';
import { Tarif } from '../../models/tarif.models';
import { API_BASE_URL } from '../../services/auth.service';
import { Landing } from './landing';

describe('Landing (page d\'accueil publique)', () => {
  let fixture: ComponentFixture<Landing>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const roomCards = () => el.querySelectorAll('app-room-card');
  const rooms: Salle[] = [
    { id: 1, nom: 'Salle Créative', capacite: 8, type: 'SALLE_REUNION', typeLibelle: 'Salle de réunion',
      equipements: [{ id: 1, nom: 'Projecteur' }], actif: true, dateCreation: '', photos: [] },
    { id: 2, nom: 'Salle Calme', capacite: 4, type: 'SALLE_INDIVIDUELLE', typeLibelle: 'Salle individuelle',
      equipements: [], actif: true, dateCreation: '', photos: [] },
    { id: 3, nom: 'Espace Équipe', capacite: 20, type: 'SALLE_FORMATION_GROUPE', typeLibelle: 'Salle de formation',
      equipements: [], actif: true, dateCreation: '', photos: [] },
  ];
  const tariffs: Tarif[] = [
    { typeSalle: 'SALLE_REUNION', typeLibelle: 'Salle de réunion', tarifHoraire: 40, tarifJournalier: 200, devise: 'TND', configure: true, updatedAt: null },
    { typeSalle: 'SALLE_INDIVIDUELLE', typeLibelle: 'Salle individuelle', tarifHoraire: 20, tarifJournalier: 100, devise: 'TND', configure: true, updatedAt: null },
    { typeSalle: 'SALLE_FORMATION_GROUPE', typeLibelle: 'Salle de formation', tarifHoraire: 70, tarifJournalier: 300, devise: 'TND', configure: true, updatedAt: null },
  ];

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Landing],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Landing);
    el = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/public/salles`).flush(rooms);
    http.expectOne(`${API_BASE_URL}/public/tarifs`).flush(tariffs);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('affiche le titre, l\'accroche et les deux actions du hero', () => {
    expect(el.querySelector('h1')?.textContent).toContain('Calma WorkSpace');
    expect(el.textContent).toContain('Travaillez. Collaborez. Inspirez-vous.');
    const ctas = Array.from(el.querySelectorAll('.hero__ctas a')).map((a) => a.textContent?.trim());
    expect(ctas.some((t) => t?.includes('Réserver une salle'))).toBe(true);
    expect(ctas.some((t) => t?.includes('Découvrir Calma'))).toBe(true);
  });

  it('visiteur : « Réserver » mène à la connexion et « Créer un compte » à l\'inscription', () => {
    expect(el.querySelector('.hero__ctas .btn--cta')?.getAttribute('href')).toBe('/login');
    expect(el.querySelector('.join__cta')?.getAttribute('href')).toBe('/register');
    expect(el.querySelector('.join__cta')?.textContent).toContain('Créer un compte');
  });

  it('présente les quatre avantages et les trois étapes', () => {
    expect(el.querySelectorAll('.benefit')).toHaveLength(4);
    expect(el.querySelectorAll('.step')).toHaveLength(3);
  });

  it('affiche les trois salles avec capacité et prix en DT, et le comparatif des tarifs', () => {
    expect(roomCards()).toHaveLength(3);
    expect(roomCards()[0].textContent).toContain('Salle Créative');
    expect(roomCards()[0].textContent).toContain('8 personnes');
    expect(roomCards()[2].textContent).toContain('70,000 DT');
    expect(el.querySelectorAll('#tarifs tbody tr')).toHaveLength(3);
  });

  it('la recherche du header filtre les salles (sans tenir compte des accents) et peut être effacée', () => {
    const input = el.querySelector<HTMLInputElement>('#site-search')!;
    input.value = 'reunion'; // sans accent : trouve « réunions créatives »
    input.dispatchEvent(new Event('input'));
    el.querySelector<HTMLFormElement>('form[role="search"]')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(roomCards()).toHaveLength(1);
    expect(roomCards()[0].textContent).toContain('Salle Créative');
    expect(el.querySelector('.rooms__filter')?.textContent).toContain('1 résultat');

    el.querySelector<HTMLButtonElement>('.rooms__clear')!.click();
    fixture.detectChanges();
    expect(roomCards()).toHaveLength(3);
  });

  it('recherche sans résultat : message d\'aide', () => {
    const input = el.querySelector<HTMLInputElement>('#site-search')!;
    input.value = 'piscine';
    input.dispatchEvent(new Event('input'));
    el.querySelector<HTMLFormElement>('form[role="search"]')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(roomCards()).toHaveLength(0);
    expect(el.querySelector('.rooms__empty')).not.toBeNull();
  });

  it('le pied de page contient le contact et les liens légaux', () => {
    const footer = el.querySelector('#contact')!;
    expect(footer.textContent).toContain('contact@calma.tn');
    expect(footer.textContent).toContain('Tunis, Tunisie');
    expect(footer.textContent).toContain('Politique de confidentialité');
    expect(footer.textContent).toContain('Conditions d\'utilisation');
  });
});
