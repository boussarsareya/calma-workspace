import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { PROFIL_OPTIONS, ROLE_LABELS } from '../../models/auth.models';
import { Reservation } from '../../models/reservation.models';
import { AuthService } from '../../services/auth.service';
import { ReservationService } from '../../services/reservation.service';
import { Logo } from '../../shared/logo/logo';
import { NAV_ITEMS } from './nav-items';

export interface NavNotification {
  icon: string;
  message: string;
  detail: string;
}

/** Rappel affiché si la réservation commence dans moins de 48 h. */
const RAPPEL_MS = 48 * 3600 * 1000;

@Component({
  selector: 'app-navbar',
  imports: [Logo, RouterLink, RouterLinkActive, MatToolbarModule, MatButtonModule, MatIconModule, MatMenuModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar {
  private readonly authService = inject(AuthService);
  private readonly reservationService = inject(ReservationService);
  private readonly router = inject(Router);

  protected readonly isAuthenticated = this.authService.isAuthenticated;
  protected readonly user = this.authService.currentUser;

  /** Liens visibles pour le rôle de l'utilisateur connecté. */
  protected readonly items = computed(() => {
    const role = this.user()?.role;
    return NAV_ITEMS.filter((item) => !item.roles || (role !== undefined && item.roles.includes(role)));
  });

  /** Prénom (ou nom pour une session ouverte avant l'ajout du prénom). */
  protected readonly displayName = computed(() => this.user()?.prenom || this.user()?.nom || '');

  protected readonly initials = computed(() => {
    const u = this.user();
    const letters = [u?.prenom, u?.nom].filter(Boolean).map((s) => s!.trim().charAt(0).toUpperCase());
    return letters.join('').slice(0, 2) || '?';
  });

  /** Inscrit : son profil (Étudiant, Développeur…) ; sinon son rôle. */
  protected readonly roleLabel = computed(() => {
    const u = this.user();
    if (!u) {
      return '';
    }
    if (u.role === 'INSCRIT' && u.profil) {
      return PROFIL_OPTIONS.find((p) => p.value === u.profil)?.label ?? ROLE_LABELS[u.role];
    }
    return ROLE_LABELS[u.role];
  });

  protected readonly isInscrit = computed(() => this.user()?.role === 'INSCRIT');

  /** null : pas encore chargées (chargement à l'ouverture du menu). */
  protected readonly notifications = signal<NavNotification[] | null>(null);
  protected readonly notificationsError = signal(false);

  /** Rappels calculés à partir des réservations à venir : début proche, paiement en attente. */
  protected loadNotifications(): void {
    this.notificationsError.set(false);
    this.reservationService.mesReservations().subscribe({
      next: ({ aVenir }) => this.notifications.set(buildNotifications(aVenir, Date.now())),
      error: () => {
        this.notifications.set([]);
        this.notificationsError.set(true);
      },
    });
  }

  protected logout(): void {
    this.authService.logout().subscribe(() => void this.router.navigate(['/login']));
  }
}

export function buildNotifications(aVenir: Reservation[], now: number): NavNotification[] {
  const notifications: NavNotification[] = [];
  for (const r of aVenir) {
    const debut = toDate(r.date, r.heureDebut).getTime();
    if (debut - now <= RAPPEL_MS) {
      notifications.push({
        icon: 'alarm',
        message: `${r.salleNom} ${jourRelatif(r.date, now)} à ${r.heureDebut}`,
        detail: 'Votre réservation approche.',
      });
    }
  }
  for (const r of aVenir) {
    if (r.statutPaiement === 'EN_ATTENTE') {
      notifications.push({
        icon: 'payments',
        message: `Paiement en attente · ${r.salleNom}`,
        detail: `Réservation du ${toDate(r.date, r.heureDebut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.`,
      });
    }
  }
  return notifications.slice(0, 5);
}

function toDate(date: string, heure: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  const [h, min] = heure.split(':').map(Number);
  return new Date(y, m - 1, d, h, min);
}

function jourRelatif(date: string, now: number): string {
  const today = new Date(now);
  const [y, m, d] = date.split('-').map(Number);
  const diff = Math.round((new Date(y, m - 1, d).getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86_400_000);
  return diff === 0 ? 'aujourd\'hui' : diff === 1 ? 'demain' : `le ${d}/${String(m).padStart(2, '0')}`;
}
