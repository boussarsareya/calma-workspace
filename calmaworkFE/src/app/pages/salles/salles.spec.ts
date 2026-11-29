import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Salle } from '../../models/salle.models';
import { API_BASE_URL } from '../../services/auth.service';
import { Salles } from './salles';

const URL = `${API_BASE_URL}/salles`;

const SALLES: Salle[] = [
  {
    id: 10, nom: 'Salle Atlas', capacite: 12, type: 'SALLE_REUNION', typeLibelle: 'Salle de réunion',
    equipements: [{ id: 1, nom: 'Projecteur' }], actif: true, dateCreation: '2026-01-15T10:00:00',
  },
  {
    id: 11, nom: 'Salle Zéphyr', capacite: 1, type: 'SALLE_INDIVIDUELLE', typeLibelle: 'Salle individuelle',
    equipements: [{ id: 2, nom: 'Wi-Fi' }], actif: true, dateCreation: '2026-01-14T10:00:00',
  },
];

describe('Salles (catalogue US07)', () => {
  let fixture: ComponentFixture<Salles>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const cards = () => el.querySelectorAll('app-salle-card');
  const text = (testId: string) => el.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim();

  async function create(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [Salles],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(Salles);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  }

  function flush(salles: Salle[]): void {
    http.expectOne(URL).flush(salles);
    fixture.detectChanges();
  }

  function setValue(id: string, value: string): void {
    const field = el.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!;
    field.value = value;
    field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
    fixture.detectChanges();
  }

  afterEach(() => http?.verify());

  it('chargement : indicateur annoncé tant que la réponse n’est pas arrivée', async () => {
    await create();

    expect(el.querySelector('app-loading-state')).not.toBeNull();
    flush(SALLES);
    expect(el.querySelector('app-loading-state')).toBeNull();
  });

  it('résultats : une carte par salle active avec capacité, type, équipements et lien vers la fiche', async () => {
    await create();
    flush(SALLES);

    expect(cards()).toHaveLength(2);
    const atlas = text('salle-card-10')!;
    expect(atlas).toContain('Salle Atlas');
    expect(atlas).toContain("Jusqu'à 12 personnes");
    expect(atlas).toContain('Salle de réunion');
    expect(atlas).toContain('Projecteur');
    expect(text('salle-card-11')).toContain("Jusqu'à 1 personne");
    expect(el.querySelector('[data-testid="salle-card-10"] a')!.getAttribute('href')).toBe('/salles/10');
    // Pas de badge de disponibilité dans le catalogue : il ne dépend pas d'un créneau
    expect(el.querySelector('app-status-badge')).toBeNull();
  });

  it('vide : état vide explicite', async () => {
    await create();
    flush([]);

    expect(el.querySelector('app-empty-state')?.textContent).toContain('Aucune salle disponible pour le moment');
  });

  it('erreur : message d’erreur puis rechargement avec « Réessayer »', async () => {
    await create();
    http.expectOne(URL).flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(text('salles-error')).toContain('Impossible de charger le catalogue');
    el.querySelector<HTMLButtonElement>('.salles__retry')!.click();
    fixture.detectChanges();
    flush(SALLES);
    expect(cards()).toHaveLength(2);
  });

  it('filtres : par texte (accents ignorés, nom ou équipement) et par type', async () => {
    await create();
    flush(SALLES);

    setValue('filtre-texte', 'zephyr');
    expect(cards()).toHaveLength(1);
    expect(text('salle-card-11')).toContain('Salle Zéphyr');

    setValue('filtre-texte', 'projecteur');
    expect(cards()).toHaveLength(1);
    expect(text('salles-count')).toContain('1 salle sur 2');

    setValue('filtre-texte', '');
    setValue('filtre-type', 'SALLE_INDIVIDUELLE');
    expect(cards()).toHaveLength(1);
    expect(text('salle-card-11')).toBeTruthy();
  });

  it('filtres sans résultat : état vide et réinitialisation', async () => {
    await create();
    flush(SALLES);

    setValue('filtre-texte', 'inexistante');
    expect(cards()).toHaveLength(0);
    expect(el.textContent).toContain('Aucune salle ne correspond à vos filtres');

    el.querySelector<HTMLButtonElement>('app-empty-state button')!.click();
    fixture.detectChanges();
    expect(cards()).toHaveLength(2);
  });
});
