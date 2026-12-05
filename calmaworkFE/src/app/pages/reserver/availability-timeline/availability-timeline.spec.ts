import { ComponentRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { SalleDisponibilite, Selection } from '../../../models/room-finder.models';
import { AvailabilityTimeline } from './availability-timeline';

const DISPO: SalleDisponibilite = {
  salle: { id: 1, nom: 'Salle Atlas', capacite: 8, type: 'SALLE_REUNION', typeLibelle: 'Salle de réunion', equipements: [], actif: true, dateCreation: '', photos: [] },
  regles: { heureOuverture: '08:00', heureFermeture: '20:00', dureeMaxMinutes: 240, tempsBattementMinutes: 15, pasMinutes: 30 },
  occupations: [{ heureDebut: '10:00', heureFin: '11:00' }],
  plagesLibres: [{ heureDebut: '08:00', heureFin: '09:45' }, { heureDebut: '11:15', heureFin: '20:00' }],
  tarif: null,
};

describe('AvailabilityTimeline', () => {
  let el: HTMLElement;
  let ref: ComponentRef<AvailabilityTimeline>;
  let emitted: Selection[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AvailabilityTimeline] }).compileComponents();
    const fixture = TestBed.createComponent(AvailabilityTimeline);
    ref = fixture.componentRef;
    ref.setInput('salles', [DISPO]);
    ref.setInput('heureMin', 8 * 60);
    ref.setInput('heureMax', 20 * 60);
    ref.setInput('selection', { debut: 12 * 60, fin: 13 * 60 });
    ref.setInput('libres', new Set([1]));
    emitted = [];
    fixture.componentInstance.selectionChange.subscribe((s) => emitted.push(s));
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('une ligne par salle, segments colorés et texturés, heures sur l\'axe', () => {
    expect(el.querySelector('[data-testid="ligne-1"]')?.textContent).toContain('Salle Atlas');
    const etats = [...el.querySelectorAll<HTMLElement>('.seg')].map((s) => s.dataset['etat']);
    expect(etats).toEqual(['libre', 'indisponible', 'occupe', 'indisponible', 'libre']);
    expect(el.querySelector('.seg--occupe')!.getAttribute('title')).toBe('Occupé · 10:00 – 11:00');
    expect(el.textContent).toContain('08:00');
    expect(el.textContent).toContain('20:00');
  });

  it('sélection affichée avec ses marqueurs de début et de fin', () => {
    expect(el.querySelector('[data-testid="handle-debut"]')?.textContent).toContain('12:00');
    expect(el.querySelector('[data-testid="handle-fin"]')?.textContent).toContain('13:00');
  });

  it('clavier : flèches sur les poignées pour avancer le début ou allonger la fin (pas de 30 min)', () => {
    const key = (testId: string, key: string) =>
      el.querySelector(`[data-testid="${testId}"]`)!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    key('handle-fin', 'ArrowRight');
    key('handle-debut', 'ArrowLeft');
    expect(emitted).toEqual([{ debut: 720, fin: 810 }, { debut: 690, fin: 780 }]);
  });

  it('la sélection ne descend jamais sous 30 min', () => {
    ref.setInput('selection', { debut: 720, fin: 750 });
    el.querySelector('[data-testid="handle-fin"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(emitted).toEqual([]);
  });
});
