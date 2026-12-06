import { Component, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { Profil, UserSummary } from '../../models/auth.models';
import { Home, resolveDashboardProfile } from './home';

@Component({ selector: 'app-student-dashboard', standalone: true, template: '' })
class StudentDashboardStub {}

@Component({ selector: 'app-secondary-dashboard', standalone: true, template: '' })
class SecondaryDashboardStub {}

@Component({ selector: 'app-developer-dashboard', standalone: true, template: '' })
class DeveloperDashboardStub {}

@Component({ selector: 'app-entrepreneur-dashboard', standalone: true, template: '' })
class EntrepreneurDashboardStub {}

@Component({ selector: 'app-agent-suivi-dashboard', standalone: true, template: '' })
class AgentSuiviDashboardStub {}

@Component({ selector: 'app-agent-paiement-dashboard', standalone: true, template: '' })
class AgentPaiementDashboardStub {}

describe('resolveDashboardProfile', () => {
  it.each<Profil>(['ETUDIANT', 'ELEVE_SECONDAIRE', 'DEVELOPPEUR', 'ENTREPRENEUR'])(
    'conserve le tableau de bord correspondant au profil %s',
    (profile) => {
      expect(resolveDashboardProfile(profile)).toBe(profile);
    },
  );

  it('utilise le tableau de bord étudiant pour une ancienne session sans profil', () => {
    expect(resolveDashboardProfile(undefined)).toBe('ETUDIANT');
  });
});

describe('Home profile dashboards', () => {
  it.each([
    ['ETUDIANT', 'app-student-dashboard'],
    ['ELEVE_SECONDAIRE', 'app-secondary-dashboard'],
    ['DEVELOPPEUR', 'app-developer-dashboard'],
    ['ENTREPRENEUR', 'app-entrepreneur-dashboard'],
  ] as const)('affiche %s dans un tableau de bord dédié', async (profile, expectedSelector) => {
    const user = signal<UserSummary>({
      id: 1,
      nom: 'Ben Salah',
      prenom: 'Eya',
      profil: profile,
      role: 'INSCRIT',
    });

    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        {
          provide: AuthService,
          useValue: { currentUser: user, me: () => of(user()) },
        },
      ],
    })
      .overrideComponent(Home, {
        set: {
          imports: [
            MatIconModule,
            StudentDashboardStub,
            SecondaryDashboardStub,
            DeveloperDashboardStub,
            EntrepreneurDashboardStub,
            AgentSuiviDashboardStub,
            AgentPaiementDashboardStub,
          ],
        },
      })
      .compileComponents();

    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector(expectedSelector)).not.toBeNull();
    expect(
      fixture.nativeElement.querySelectorAll(
        'app-student-dashboard, app-secondary-dashboard, app-developer-dashboard, app-entrepreneur-dashboard',
      ),
    ).toHaveLength(1);
  });
});
