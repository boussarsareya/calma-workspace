import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Salle } from '../../models/salle.models';
import { API_BASE_URL } from '../../services/auth.service';
import { SallesRecherche, aujourdhui } from './salles-recherche';

const URL = `${API_BASE_URL}/salles/disponibles`;
const DANS_UNE_SEMAINE = aujourdhui(new Date(Date.now() + 7 * 24 * 3600 * 1000));
const HIER = aujourdhui(new Date(Date.now() - 24 * 3600 * 1000));

const SALLES: Salle[] = [
  {
    id: 10, nom: 'Salle Atlas', capacite: 12, type: 'SALLE_REUNION', typeLibelle: 'Salle de réunion',
    equipements: [{ id: 1, nom: 'Projecteur' }], actif: true, dateCreation: '2026-01-15T10:00:00',
  },
  {
    id: 11, nom: 'Salle Orion', capacite: 20, type: 'SALLE_FORMATION_GROUPE', typeLibelle: 'Salle de formation de groupe',
    equipements: [], actif: true, dateCreation: '2026-01-14T10:00:00',
  },
];

describe('SallesRecherche (US08)', () => {
  let fixture: ComponentFixture<SallesRecherche>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const text = (testId: string) => el.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim() ?? '';
  const input = (id: string) => el.querySelector<HTMLInputElement>(`#${id}`)!;

  function setValue(id: string, value: string): void {
    input(id).value = value;
    input(id).dispatchEvent(new Event('input'));
  }

  function fill(date: string, debut: string, fin: string, nombre: string): void {
    setValue('date', date);
    setValue('heureDebut', debut);
    setValue('heureFin', fin);
    setValue('nombrePersonnes', nombre);
  }

  function submit(): void {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    fixture.detectChanges();
  }

  function expectRequest(): TestRequest {
    return http.expectOne((r) => r.url === URL);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SallesRecherche],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(SallesRecherche);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('état initial : date du jour, 1 personne, aucun résultat ni requête ; champs libellés', () => {
    expect(input('date').value).toBe(aujourdhui());
    expect(input('date').min).toBe(aujourdhui());
    expect(input('nombrePersonnes').value).toBe('1');
    expect(el.querySelector('app-salle-card')).toBeNull();
    expect(el.querySelector('app-empty-state')).toBeNull();
    for (const id of ['date', 'heureDebut', 'heureFin', 'nombrePersonnes']) {
      expect(el.querySelector(`label[for="${id}"]`), id).not.toBeNull();
    }
  });

  it('validations : champs obligatoires, sans appel au serveur', () => {
    setValue('date', '');
    setValue('nombrePersonnes', '');
    submit();

    expect(text('date-error')).toContain('La date est obligatoire');
    expect(text('heureDebut-error')).toContain("L'heure de début est obligatoire");
    expect(text('heureFin-error')).toContain("L'heure de fin est obligatoire");
    expect(text('nombrePersonnes-error')).toContain('Le nombre de personnes est obligatoire');
    http.expectNone(() => true);
  });

  it('validations : fin avant ou égale au début, recalculée quand le début change', () => {
    fill(DANS_UNE_SEMAINE, '12:00', '10:00', '4');
    submit();
    expect(text('heureFin-error')).toContain("L'heure de fin doit être postérieure à l'heure de début");

    setValue('heureDebut', '09:00');
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="heureFin-error"]')).toBeNull();

    setValue('heureFin', '09:00');
    submit();
    expect(text('heureFin-error')).toContain('postérieure');
    http.expectNone(() => true);
  });

  it('validations : nombre de personnes entier, au moins 1', () => {
    fill(DANS_UNE_SEMAINE, '10:00', '12:00', '0');
    submit();
    expect(text('nombrePersonnes-error')).toContain('Il faut au moins 1 personne');

    setValue('nombrePersonnes', '2.5');
    fixture.detectChanges();
    expect(text('nombrePersonnes-error')).toContain('nombre entier');
    http.expectNone(() => true);
  });

  it('validations : date passée refusée, créneau du jour déjà commencé refusé', () => {
    fill(HIER, '10:00', '12:00', '2');
    submit();
    expect(text('date-error')).toContain('La date ne peut pas être dans le passé');

    fill(aujourdhui(), '00:00', '23:59', '2');
    submit();
    expect(text('heureDebut-error')).toContain('Ce créneau a déjà commencé');
    http.expectNone(() => true);
  });

  it('résultats : critères envoyés, chargement, cartes « Libre » avec lien vers la fiche', () => {
    fill(DANS_UNE_SEMAINE, '09:00', '11:00', '4');
    submit();

    const req = expectRequest();
    expect(req.request.params.get('date')).toBe(DANS_UNE_SEMAINE);
    expect(req.request.params.get('heureDebut')).toBe('09:00');
    expect(req.request.params.get('heureFin')).toBe('11:00');
    expect(req.request.params.get('nombrePersonnes')).toBe('4');
    expect(el.querySelector('app-loading-state')).not.toBeNull();
    expect(el.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(true);

    req.flush(SALLES);
    fixture.detectChanges();

    expect(el.querySelector('app-loading-state')).toBeNull();
    expect(el.querySelectorAll('app-salle-card')).toHaveLength(2);
    const [annee, mois, jour] = DANS_UNE_SEMAINE.split('-');
    expect(text('resultats-resume')).toBe(`2 salles disponibles le ${jour}/${mois}/${annee} de 09:00 à 11:00 pour 4 personnes`);
    expect(text('annonce')).toContain('2 salles disponibles');
    // Badge : icône + texte « Libre » (jamais la couleur seule)
    const badges = el.querySelectorAll('app-status-badge');
    expect(badges).toHaveLength(2);
    expect(badges[0].textContent).toContain('Libre');
    expect(el.querySelector('[data-testid="salle-card-10"] a')!.getAttribute('href')).toBe('/salles/10');
  });

  it('aucun résultat : état vide explicite avec conseil d’élargir la recherche', () => {
    fill(DANS_UNE_SEMAINE, '09:00', '11:00', '40');
    submit();
    expectRequest().flush([]);
    fixture.detectChanges();

    const empty = el.querySelector('app-empty-state')!.textContent!;
    expect(empty).toContain('Aucune salle disponible sur ce créneau');
    expect(empty).toContain('Élargissez votre recherche');
    expect(text('annonce')).toBe('Aucune salle disponible sur ce créneau.');
  });

  it('erreur 400 : message du serveur affiché sous le champ concerné et dans l’alerte', () => {
    fill(DANS_UNE_SEMAINE, '09:00', '11:00', '4');
    submit();
    expectRequest().flush(
      { status: 400, message: 'Des champs sont invalides', fieldErrors: [{ field: 'date', message: "Cette date n'existe pas" }] },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    expect(text('date-error')).toBe("Cette date n'existe pas");
    expect(text('error-message')).toBe('Des champs sont invalides');
    expect(el.querySelector('app-salle-card')).toBeNull();
  });

  it('erreur serveur : alerte, puis nouvelle recherche réussie', () => {
    fill(DANS_UNE_SEMAINE, '09:00', '11:00', '4');
    submit();
    expectRequest().flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(text('error-message')).toContain('La recherche a échoué');
    expect(el.querySelector('app-alert [role="alert"]')).not.toBeNull();

    submit();
    expectRequest().flush(SALLES);
    fixture.detectChanges();
    expect(el.querySelector('app-alert')).toBeNull();
    expect(el.querySelectorAll('app-salle-card')).toHaveLength(2);
  });
});
