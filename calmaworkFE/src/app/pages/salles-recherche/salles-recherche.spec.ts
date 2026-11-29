import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { Planning } from '../../models/planning.models';
import { API_BASE_URL } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { decalerDate } from './planning/planning-geometry';
import { SallesRecherche, aujourdhui } from './salles-recherche';

const URL = `${API_BASE_URL}/salles/planning`;
const AUJOURDHUI = aujourdhui();
const DEMAIN = decalerDate(AUJOURDHUI, 1);

function planning(date: string): Planning {
  return {
    date,
    plageAffichage: { debut: '08:00', fin: '20:00' },
    salles: [{
      id: 1, nom: 'Salle Atlas', capacite: 12, type: 'SALLE_REUNION', typeLibelle: 'Salle de réunion', equipements: [],
      regle: {
        typeSalle: 'SALLE_REUNION', typeLibelle: 'Salle de réunion', heureOuverture: '08:00', heureFermeture: '20:00',
        dureeMaxMinutes: 240, tempsBattementMinutes: 15, parDefaut: true, updatedAt: null,
      },
      occupations: [{ debut: '10:00', fin: '12:00' }],
      blocagesBattement: [{ debut: '09:45', fin: '10:00' }, { debut: '12:00', fin: '12:15' }],
      creneauxLibres: [{ debut: '12:15', fin: '20:00' }],
    }],
  };
}

describe('SallesRecherche : calendrier des disponibilités (US08)', () => {
  let fixture: ComponentFixture<SallesRecherche>;
  let el: HTMLElement;
  let http: HttpTestingController;
  const notifications = { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() };

  const text = (testId: string) => el.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim() ?? '';
  const bouton = (testId: string) => el.querySelector<HTMLButtonElement>(`button[data-testid="${testId}"]`)!;
  const click = (testId: string) => {
    bouton(testId).click();
    fixture.detectChanges();
  };
  const requete = (): TestRequest => http.expectOne((r) => r.url === URL);

  function flush(p: Planning): void {
    requete().flush(p);
    fixture.detectChanges();
  }

  function saisir(id: string, valeur: string): void {
    const input = el.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = valeur;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  beforeEach(async () => {
    notifications.error.mockReset();
    await TestBed.configureTestingModule({
      imports: [SallesRecherche],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: NotificationService, useValue: notifications },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SallesRecherche);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('vue unique : calendrier chargé dès l’ouverture (date du jour, 1 personne), sans mode Liste', () => {
    const req = requete();
    expect(req.request.params.get('date')).toBe(AUJOURDHUI);
    expect(req.request.params.get('nombrePersonnes')).toBe('1');
    expect(el.querySelector('app-loading-state')).not.toBeNull();
    expect(el.querySelector('[data-testid="vue-liste"], mat-button-toggle-group, #heureDebut')).toBeNull();
    expect(el.querySelector('h1')!.textContent).toContain('Rechercher une salle');
    expect(el.querySelector('[data-testid="planning-legend"]')).not.toBeNull();

    req.flush(planning(AUJOURDHUI));
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="planning-grid"]')).not.toBeNull();
    expect(text('col-head-1')).toContain('Salle Atlas');
    expect(bouton('jour-precedent').disabled).toBe(true);
  });

  it('chiffres du jour calculés sur les données réelles du planning', () => {
    flush(planning(AUJOURDHUI));

    const stats = Array.from(el.querySelectorAll('app-stat-card')).map((c) => c.textContent!);
    expect(stats).toHaveLength(4);
    expect(stats[0]).toContain('Salles proposées');
    expect(stats[2]).toContain('Réservations');
  });

  it('navigation : désactivée pendant le chargement ; jour suivant puis retour à aujourd’hui', () => {
    expect(bouton('aujourdhui').disabled).toBe(true);
    flush(planning(AUJOURDHUI));

    click('jour-suivant');
    const req = requete();
    expect(req.request.params.get('date')).toBe(DEMAIN);
    req.flush(planning(DEMAIN));
    fixture.detectChanges();
    expect(text('planning-titre')).toContain(String(Number(DEMAIN.split('-')[2])));
    expect(bouton('jour-precedent').disabled).toBe(false);

    click('aujourdhui');
    expect(requete().request.params.get('date')).toBe(AUJOURDHUI);
  });

  it('filtres : date, nombre de personnes et type rechargent le calendrier', () => {
    flush(planning(AUJOURDHUI));

    saisir('planning-date', DEMAIN);
    expect(requete().request.params.get('date')).toBe(DEMAIN);
    fixture.detectChanges();

    saisir('planning-personnes', '8');
    const req = requete();
    expect(req.request.params.get('nombrePersonnes')).toBe('8');
    req.flush(planning(DEMAIN));
    fixture.detectChanges();

    const type = el.querySelector<HTMLSelectElement>('#planning-type')!;
    type.value = 'SALLE_REUNION';
    type.dispatchEvent(new Event('change'));
    const reqType = requete();
    expect(reqType.request.params.get('type')).toBe('SALLE_REUNION');
    expect(reqType.request.params.get('nombrePersonnes')).toBe('8');
  });

  it('validations : nombre de personnes invalide ou date passée, sans appel au serveur', () => {
    flush(planning(AUJOURDHUI));

    saisir('planning-personnes', '0');
    expect(text('planning-personnes-error')).toContain('entre 1 et 9999');
    expect(el.querySelector('#planning-personnes')!.getAttribute('aria-invalid')).toBe('true');

    saisir('planning-personnes', '2');
    requete().flush(planning(AUJOURDHUI));
    fixture.detectChanges();
    saisir('planning-date', decalerDate(AUJOURDHUI, -1));
    expect(text('planning-date-error')).toContain('passé');
    http.expectNone(() => true);
  });

  it('aucune salle : état vide explicite avec conseil', () => {
    flush({ ...planning(AUJOURDHUI), salles: [] });

    const vide = el.querySelector('app-empty-state')!.textContent!;
    expect(vide).toContain('Aucune salle disponible sur cette date');
    expect(vide).toContain('Réduisez le nombre de personnes');
  });

  it('erreur serveur : alerte, notification, puis « Réessayer »', () => {
    requete().flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(text('planning-error')).toContain('Impossible de charger le calendrier');
    expect(notifications.error).toHaveBeenCalledOnce();
    el.querySelector<HTMLButtonElement>('.retry')!.click();
    flush(planning(AUJOURDHUI));
    expect(el.querySelector('[data-testid="planning-grid"]')).not.toBeNull();
  });

  it('erreur 400 : message du serveur sous le champ date et dans l’alerte', () => {
    requete().flush(
      { status: 400, message: 'Des champs sont invalides', fieldErrors: [{ field: 'date', message: 'La date ne peut pas être dans le passé' }] },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    expect(text('planning-error')).toBe('La date ne peut pas être dans le passé');
    expect(text('planning-date-error')).toBe('La date ne peut pas être dans le passé');
    expect(notifications.error).not.toHaveBeenCalled();
  });

  it('choix d’un créneau : récapitulatif, fin ajustable, « Réserver » désactivé (Bientôt disponible)', () => {
    flush(planning(DEMAIN));

    el.querySelector<HTMLButtonElement>('[data-testid="slot-libre-14:15"]')!.click();
    fixture.detectChanges();

    expect(text('recap-salle')).toContain('Salle Atlas');
    expect(text('recap-resume')).toContain('14:15 – 15:15');
    expect(text('recap-resume')).toContain('1 h');
    expect(bouton('recap-reserver').disabled).toBe(true);
    expect(el.textContent).toContain('Bientôt disponible');

    const fin = el.querySelector<HTMLSelectElement>('#recap-fin')!;
    expect(Array.from(fin.options).at(-1)!.value).toBe('18:15'); // durée maximale 4 h
    fin.value = '16:15';
    fin.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(text('recap-resume')).toContain('14:15 – 16:15');
    expect(text('recap-resume')).toContain('2 h');

    el.querySelector<HTMLButtonElement>('[aria-label="Fermer le récapitulatif"]')!.click();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="slot-summary"]')).toBeNull();
  });

  it('design de l’espace gérant : palette claire forcée sur la page', () => {
    flush(planning(AUJOURDHUI));
    expect(el.classList).toContain('theme-light');
  });
});
