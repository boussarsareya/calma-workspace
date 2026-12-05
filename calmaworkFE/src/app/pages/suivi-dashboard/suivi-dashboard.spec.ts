import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { SalleOccupation } from '../../models/planning.models';
import { Salle } from '../../models/salle.models';
import { AuthService } from '../../services/auth.service';
import { PlanningService } from '../../services/planning.service';
import { PublicCatalogueService } from '../../services/public-catalogue.service';
import { SuiviDashboard } from './suivi-dashboard';

const occupation: SalleOccupation = {
  salleId: 7,
  salleNom: 'Salle Atlas',
  salleType: 'SALLE_REUNION',
  salleTypeLibelle: 'Salle de réunion',
  capacite: 8,
  statut: 'LIBRE',
  reservationIdActuelle: null,
  inscritNomActuel: null,
  heureDebutActuelle: null,
  heureFinActuelle: null,
  reservationIdProchain: null,
  inscritNomProchain: null,
  heureDebutProchaine: null,
  heureFinProchaine: null,
};

const salle: Salle = {
  id: 7,
  nom: 'Salle Atlas',
  capacite: 8,
  type: 'SALLE_REUNION',
  typeLibelle: 'Salle de réunion',
  equipements: [],
  actif: true,
  dateCreation: '',
  photos: [{
    id: 12,
    salleId: 7,
    url: '/uploads/salle-atlas.jpg',
    nomFichier: 'salle-atlas.jpg',
    typeMime: 'image/jpeg',
    tailleOctets: 1024,
    principale: true,
    ordreAffichage: 0,
    dateAjout: '',
  }],
};

describe('SuiviDashboard', () => {
  let fixture: ComponentFixture<SuiviDashboard>;
  let el: HTMLElement;

  async function create(catalogue: Salle[] | Error): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [SuiviDashboard],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { currentUser: () => null } },
        { provide: PlanningService, useValue: { planningDuJour: () => of([]), occupationActuelle: () => of([occupation]) } },
        {
          provide: PublicCatalogueService,
          useValue: {
            listSalles: () => catalogue instanceof Error ? throwError(() => catalogue) : of(catalogue),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SuiviDashboard);
    el = fixture.nativeElement;
    fixture.detectChanges();
  }

  afterEach(() => fixture?.destroy());

  it('affiche la photo principale réelle renvoyée par le catalogue', async () => {
    await create([salle]);
    const image = el.querySelector<HTMLImageElement>('.salle-card__image');
    expect(image?.src).toContain('/uploads/salle-atlas.jpg');
    expect(image?.alt).toBe('Photo de la salle Salle Atlas');
  });

  it('affiche un espace neutre quand la salle ne possède pas de photo', async () => {
    await create([{ ...salle, photos: [] }]);
    expect(el.querySelector('.salle-card__image')).toBeNull();
    expect(el.querySelector('.salle-card__photo-placeholder')?.textContent).toContain('Photo non renseignée');
  });

  it('signale explicitement une erreur si le catalogue des photos ne se charge pas', async () => {
    await create(new Error('indisponible'));
    expect(el.textContent).toContain('Impossible de charger les photos des salles.');
  });
});
