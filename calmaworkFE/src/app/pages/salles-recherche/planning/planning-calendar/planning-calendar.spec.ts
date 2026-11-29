import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Planning, SelectionCreneau } from '../../../../models/planning.models';
import { PlanningLegend } from '../planning-legend/planning-legend';
import { PlanningCalendar } from './planning-calendar';

const REGLE_REUNION = {
  typeSalle: 'SALLE_REUNION' as const, typeLibelle: 'Salle de réunion', heureOuverture: '08:00', heureFermeture: '20:00',
  dureeMaxMinutes: 90, tempsBattementMinutes: 15, parDefaut: true, updatedAt: null,
};
const REGLE_FORMATION = {
  ...REGLE_REUNION, typeSalle: 'SALLE_FORMATION_GROUPE' as const, typeLibelle: 'Salle de formation de groupe',
  heureOuverture: '09:00', heureFermeture: '18:00', dureeMaxMinutes: 480, tempsBattementMinutes: 30,
};

function planning(date: string): Planning {
  return {
    date,
    plageAffichage: { debut: '08:00', fin: '20:00' },
    salles: [
      {
        id: 1, nom: 'Salle Atlas', capacite: 12, type: 'SALLE_REUNION', typeLibelle: 'Salle de réunion',
        equipements: [{ id: 1, nom: 'Projecteur' }, { id: 2, nom: 'Wi-Fi' }, { id: 3, nom: 'Écran' }, { id: 4, nom: 'Climatisation' }],
        regle: REGLE_REUNION,
        occupations: [{ debut: '10:00', fin: '12:00' }],
        blocagesBattement: [{ debut: '09:45', fin: '10:00' }, { debut: '12:00', fin: '12:15' }],
        creneauxLibres: [{ debut: '08:00', fin: '09:45' }, { debut: '12:15', fin: '20:00' }],
      },
      {
        id: 2, nom: 'Salle Orion', capacite: 20, type: 'SALLE_FORMATION_GROUPE', typeLibelle: 'Salle de formation de groupe',
        equipements: [], regle: REGLE_FORMATION,
        occupations: [], blocagesBattement: [], creneauxLibres: [{ debut: '09:00', fin: '18:00' }],
      },
    ],
  };
}

describe('PlanningCalendar', () => {
  let fixture: ComponentFixture<PlanningCalendar>;
  let el: HTMLElement;
  let choisis: SelectionCreneau[];

  const col = (id: number) => el.querySelector(`[data-testid="col-${id}"]`)!;
  const libre = (id: number, debut: string) =>
    col(id).querySelector<HTMLButtonElement>(`[data-testid="slot-libre-${debut}"]`)!;

  async function create(p: Planning, maintenant = new Date(2026, 11, 1, 9, 0)): Promise<void> {
    await TestBed.configureTestingModule({ imports: [PlanningCalendar], providers: [provideRouter([])] }).compileComponents();
    fixture = TestBed.createComponent(PlanningCalendar);
    fixture.componentRef.setInput('planning', p);
    fixture.componentRef.setInput('maintenant', maintenant);
    choisis = [];
    fixture.componentInstance.choisir.subscribe((s) => choisis.push(s));
    fixture.detectChanges();
    el = fixture.nativeElement;
  }

  it('une colonne par salle avec en-tête : nom, capacité, type, équipements (+N au-delà de 3)', async () => {
    await create(planning('2026-12-03'));

    expect(el.querySelector('[data-testid="planning-grid"]')).not.toBeNull();
    const head = el.querySelector('[data-testid="col-head-1"]')!.textContent!;
    expect(head).toContain('Salle Atlas');
    expect(head).toContain('12 personnes');
    expect(head).toContain('Salle de réunion');
    expect(head).toContain('Projecteur');
    expect(head).toContain('+1');
    expect(col(1).getAttribute('aria-labelledby')).toBe('col-1');
  });

  it('blocs occupé et battement positionnés selon les heures (48 px par demi-heure depuis 08:00)', async () => {
    await create(planning('2026-12-03'));

    const occupe = col(1).querySelector<HTMLElement>('[data-testid="slot-occupe"]')!.parentElement!;
    expect(occupe.style.top).toBe('192px');
    expect(occupe.style.height).toBe('192px');
    expect(occupe.textContent).toContain('Occupé');
    expect(occupe.textContent).toContain('10:00 – 12:00');
    expect(col(1).querySelectorAll('[data-testid="slot-battement"]')).toHaveLength(2);
    // Orion ouvre à 09:00 et ferme à 18:00 : deux zones fermées
    expect(col(2).querySelectorAll('[data-testid="slot-ferme"]')).toHaveLength(2);
    expect(col(1).querySelectorAll('[data-testid="slot-ferme"]')).toHaveLength(0);
  });

  it('créneaux libres : vrais boutons de 30 min avec libellé accessible ; clic -> sélection d’une heure', async () => {
    await create(planning('2026-12-03'));

    const bouton = libre(1, '08:30');
    expect(bouton.tagName).toBe('BUTTON');
    expect(bouton.getAttribute('aria-label')).toBe('Salle Atlas, libre de 08:30 à 09:00');
    expect(bouton.disabled).toBe(false);
    // 08:00 -> 09:45 : 3 créneaux de 30 min (le reliquat 09:30-09:45 n'est pas proposé)
    expect(col(1).querySelectorAll('[data-testid^="slot-libre-"]').length).toBe(3 + 15);

    bouton.click();
    expect(choisis).toHaveLength(1);
    expect(choisis[0]).toMatchObject({ date: '2026-12-03', debut: '08:30', fin: '09:30', plage: { debut: '08:00', fin: '09:45' } });
    expect(choisis[0].salle.nom).toBe('Salle Atlas');
  });

  it('sélection limitée par la fin de la plage : 09:00 -> 09:30 seulement avant le battement', async () => {
    await create(planning('2026-12-03'));

    libre(1, '09:00').click();
    expect(choisis[0]).toMatchObject({ debut: '09:00', fin: '09:30' });
  });

  it('aujourd’hui : créneaux passés désactivés et ligne de l’heure actuelle', async () => {
    await create(planning('2026-12-01'), new Date(2026, 11, 1, 10, 7));

    expect(libre(2, '09:30').disabled).toBe(true);
    expect(libre(2, '09:30').getAttribute('aria-label')).toContain('créneau passé');
    expect(libre(2, '10:30').disabled).toBe(false);
    libre(2, '09:30').click();
    expect(choisis).toHaveLength(0);
    expect(el.querySelectorAll('[data-testid="now-line"]')).toHaveLength(2);
    expect(el.textContent).toContain('10:07');
  });

  it('autre jour : pas de ligne de l’heure actuelle ; résumé textuel de chaque colonne', async () => {
    await create(planning('2026-12-03'));

    expect(el.querySelector('[data-testid="now-line"]')).toBeNull();
    const resume = col(1).querySelector('.visually-hidden')!.textContent!;
    expect(resume).toContain('libre de 08:00 à 09:45, de 12:15 à 20:00');
    expect(resume).toContain('Occupée de 10:00 à 12:00');
  });

  it('créneau sélectionné : mis en évidence (aria-pressed)', async () => {
    await create(planning('2026-12-03'));
    fixture.componentRef.setInput('selection', {
      salle: planning('2026-12-03').salles[0], date: '2026-12-03', plage: { debut: '12:15', fin: '20:00' }, debut: '12:15', fin: '13:15',
    });
    fixture.detectChanges();

    expect(libre(1, '12:15').getAttribute('aria-pressed')).toBe('true');
    expect(libre(1, '12:45').getAttribute('aria-pressed')).toBe('true');
    expect(libre(1, '13:15').getAttribute('aria-pressed')).toBe('false');
  });
});

describe('PlanningLegend', () => {
  it('cinq états en badges, chacun avec icône et libellé (jamais la couleur seule)', async () => {
    await TestBed.configureTestingModule({ imports: [PlanningLegend] }).compileComponents();
    const fixture = TestBed.createComponent(PlanningLegend);
    fixture.detectChanges();
    const items = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('li'));

    expect(items.map((li) => li.textContent!.replace(/\s+/g, ' ').trim())).toEqual([
      'check_circle Disponible', 'event_busy Occupé', 'pending En attente', 'block Indisponible',
      'hourglass_bottom Pause / Battement',
    ]);
  });
});
