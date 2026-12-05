import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { PROFIL_OPTIONS, Profil } from '../../models/auth.models';
import { AuthService } from '../../services/auth.service';
import { Footer } from '../../shared/footer/footer';
import { Navbar } from '../../components/navbar/navbar';

interface InscritNavItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-inscrit-shell',
  imports: [RouterLink, RouterLinkActive, MatIconModule, Navbar, Footer],
  templateUrl: './inscrit-shell.html',
  styleUrl: './inscrit-shell.scss',
})
export class InscritShell {
  private readonly auth = inject(AuthService);

  protected readonly user = this.auth.currentUser;
  protected readonly profile = computed(() => this.user()?.profil ?? 'ETUDIANT');
  protected readonly profileLabel = computed(
    () => PROFIL_OPTIONS.find((option) => option.value === this.profile())?.label ?? 'Espace personnel',
  );
  protected readonly navItems = computed(() => profileNavItems(this.profile()));
}

function profileNavItems(profile: Profil): InscritNavItem[] {
  const dashboardLabels: Record<Profil, string> = {
    ETUDIANT: 'Mon espace étudiant',
    ELEVE_SECONDAIRE: 'Mon espace révisions',
    DEVELOPPEUR: 'Espace développeur',
    ENTREPRENEUR: 'Espace entrepreneur',
  };
  const reservationLabels: Record<Profil, string> = {
    ETUDIANT: 'Réserver une salle',
    ELEVE_SECONDAIRE: 'Trouver un espace',
    DEVELOPPEUR: 'Réserver un espace de concentration',
    ENTREPRENEUR: 'Organiser une réunion',
  };
  const historyLabels: Record<Profil, string> = {
    ETUDIANT: 'Mes réservations',
    ELEVE_SECONDAIRE: 'Mon planning',
    DEVELOPPEUR: 'Mes sessions',
    ENTREPRENEUR: 'Réunions & historique',
  };

  return [
    { label: dashboardLabels[profile], route: '/accueil', icon: 'space_dashboard' },
    { label: reservationLabels[profile], route: '/reserver', icon: profile === 'ENTREPRENEUR' ? 'groups' : 'meeting_room' },
    { label: historyLabels[profile], route: '/mes-reservations', icon: 'event_note' },
    ...(profile === 'ELEVE_SECONDAIRE'
      ? [{ label: 'Autorisations parentales', route: '/mes-autorisations', icon: 'family_restroom' }]
      : []),
    { label: 'Mon abonnement', route: '/mon-abonnement', icon: 'card_membership' },
    { label: 'Notifications', route: '/parametres-notifications', icon: 'notifications' },
    { label: 'Mon profil', route: '/profil', icon: 'account_circle' },
  ];
}
