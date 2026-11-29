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

describe('SallesRecherche : vue Calendrier (US08)', () => {
  let fixture: ComponentFixture<SallesRecherche>;
  let el: HTMLElement;
  let http: HttpTestingController;
  const notifications = { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() };

  const text = (testId: string) => el.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim() ?? '';
  const click = (testId: string) => {
    el.querySelector<HTMLElement>(`[data-testid="${testId}"] button, button[data-testid="${testId}"]`)!.click();
    fixture.detectChanges();
  };
  const requete = (): TestRequest => http.expectOne((r) => r.url === URL);

  function flush(p: Planning): void {
    requete().flush(p);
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

  it('la vue Liste reste celle par défaut, sans appel au planning', () => {
    expect(el.querySelector('#heureDebut')).not.toBeNull();
    expect(el.querySelector('[data-testid="vue-planning"]')).toBeNull();
    http.expectNone(() => true);
  });

  it('Calendrier : critères partagés envoyés, chargement, légende puis grille', () => {
    click('vue-calendrier');

    const req = requete();
    expect(req.request.params.get('date')).toBe(AUJOURDHUI);
    expect(req.request.params.get('nombrePersonnes')).toBe('1');
    expect(el.querySelector('app-loading-state')).not.toBeNull();
    expect(el.querySelector('[data-testid="planning-legend"]')).not.toBeNull();
    req.flush(planning(AUJOURDHUI));
    fixture.detectChanges();

    expect(el.querySelector('app-loading-state')).toBeNull();
    expect(el.querySelector('[data-testid="planning-grid"]')).not.toBeNull();
    expect(text('col-head-1')).toContain('Salle Atlas');
    // Aujourd'hui : impossible de reculer
    expect(el.querySelector<HTMLButtonElement>('button[data-testid="jour-precedent"]')!.disabled).toBe(true);
  });

  it('navigation : jour suivant puis retour à aujourd’hui, avec la date en titre', () => {
    click('vue-calendrier');
    flush(planning(AUJOURDHUI));

    click('jour-suivant');
    const req = requete();
    expect(req.request.params.get('date')).toBe(DEMAIN);
    // Pendant le chargement, la navigation est désactivée (pas de requêtes en rafale)
    expect(el.querySelector<HTMLButtonElement>('button[data-testid="aujourdhui"]')!.disabled).toBe(true);
    req.flush(planning(DEMAIN));
    fixture.detectChanges();
    const [a, m, j] = DEMAIN.split('-').map(Number);
    expect(text('planning-titre')).toContain(String(j));
    expect(text('planning-titre')).toContain(String(a));
    expect(el.querySelector<HTMLButtonElement>('button[data-testid="jour-precedent"]')!.disabled).toBe(false);
    expect(m).toBeGreaterThan(0);

    click('aujourdhui');
    expect(requete().request.params.get('date')).toBe(AUJOURDHUI);
  });

  it('nombre de personnes et type : rechargement avec les nouveaux critères', () => {
    click('vue-calendrier');
    flush(planning(AUJOURDHUI));

    const personnes = el.querySelector<HTMLInputElement>('#planning-personnes')!;
    personnes.value = '8';
    personnes.dispatchEvent(new Event('input'));
    personnes.dispatchEvent(new Event('change'));
    expect(requete().request.params.get('nombrePersonnes')).toBe('8');
    fixture.detectChanges();

    const type = el.querySelector<HTMLSelectElement>('#planning-type')!;
    type.value = 'SALLE_REUNION';
    type.dispatchEvent(new Event('change'));
    const req = requete();
    expect(req.request.params.get('type')).toBe('SALLE_REUNION');
    expect(req.request.params.get('nombrePersonnes')).toBe('8');
  });

  it('aucune salle : état vide explicite avec conseil', () => {
    click('vue-calendrier');
    flush({ ...planning(DEMAIN), salles: [] });

    const vide = el.querySelector('app-empty-state')!.textContent!;
    expect(vide).toContain('Aucune salle disponible sur cette date');
    expect(vide).toContain('Réduisez le nombre de personnes');
  });

  it('erreur serveur : alerte, notification, puis « Réessayer »', () => {
    click('vue-calendrier');
    requete().flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(text('planning-error')).toContain('Impossible de charger le calendrier');
    expect(notifications.error).toHaveBeenCalledOnce();
    el.querySelector<HTMLButtonElement>('.planning__retry')!.click();
    flush(planning(AUJOURDHUI));
    expect(el.querySelector('[data-testid="planning-grid"]')).not.toBeNull();
  });

  it('erreur 400 : message du serveur sur la date', () => {
    click('vue-calendrier');
    requete().flush(
      { status: 400, message: 'Des champs sont invalides', fieldErrors: [{ field: 'date', message: 'La date ne peut pas être dans le passé' }] },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    expect(text('planning-error')).toBe('La date ne peut pas être dans le passé');
    expect(notifications.error).not.toHaveBeenCalled();
  });

  it('choix d’un créneau : récapitulatif, fin ajustable, « Réserver » désactivé (Bientôt disponible)', () => {
    click('vue-calendrier');
    flush(planning(DEMAIN));

    el.querySelector<HTMLButtonElement>('[data-testid="slot-libre-14:15"]')!.click();
    fixture.detectChanges();

    expect(text('recap-salle')).toContain('Salle Atlas');
    expect(text('recap-resume')).toContain('14:15 – 15:15');
    expect(text('recap-resume')).toContain('1 h');
    const reserver = el.querySelector<HTMLButtonElement>('[data-testid="recap-reserver"]')!;
    expect(reserver.disabled).toBe(true);
    expect(el.textContent).toContain('Bientôt disponible');

    const fin = el.querySelector<HTMLSelectElement>('#recap-fin')!;
    // Durée maximale 4 h : dernière fin proposée 18:15
    expect(Array.from(fin.options).at(-1)!.value).toBe('18:15');
    fin.value = '16:15';
    fin.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(text('recap-resume')).toContain('14:15 – 16:15');
    expect(text('recap-resume')).toContain('2 h');

    el.querySelector<HTMLButtonElement>('[aria-label="Fermer le récapitulatif"]')!.click();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="slot-summary"]')).toBeNull();
  });

  it('retour à la Liste : le formulaire US08 est intact', () => {
    click('vue-calendrier');
    flush(planning(AUJOURDHUI));
    click('vue-liste');

    expect(el.querySelector('#heureDebut')).not.toBeNull();
    expect(el.querySelector('[data-testid="vue-planning"]')).toBeNull();
  });
});
