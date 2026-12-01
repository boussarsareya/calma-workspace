import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { Logo } from '../../shared/logo/logo';
import { BENEFITS, ROOMS, STEPS } from './landing.data';
import { LandingAbout } from './landing-about/landing-about';
import { LandingHero } from './landing-hero/landing-hero';
import { RoomCard } from './room-card/room-card';
import { SiteFooter } from './site-footer/site-footer';
import { SiteHeader } from './site-header/site-header';

/** Page d'accueil publique de Calma WorkSpace (vitrine), avec son propre en-tête et pied de page. */
@Component({
  selector: 'app-landing',
  imports: [MatIconModule, RouterLink, Logo, LandingAbout, LandingHero, RoomCard, SiteFooter, SiteHeader],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
  host: { class: 'brand-ui' },
})
export class Landing {
  private readonly document = inject(DOCUMENT);
  protected readonly isAuthenticated = inject(AuthService).isAuthenticated;

  protected readonly benefits = BENEFITS;
  protected readonly steps = STEPS;
  protected readonly rooms = ROOMS;

  /** Destination des actions de réservation : connexion pour un visiteur, espace personnel sinon. */
  protected readonly reserveLink = computed(() => (this.isAuthenticated() ? '/accueil' : '/login'));
  protected readonly joinLink = computed(() => (this.isAuthenticated() ? '/accueil' : '/register'));

  protected readonly query = signal('');
  protected readonly filteredRooms = computed(() => {
    const q = normalize(this.query());
    if (!q) {
      return this.rooms;
    }
    return this.rooms.filter((room) =>
      normalize([room.name, room.description, ...room.features, `${room.capacity}`].join(' ')).includes(q),
    );
  });

  protected onSearch(query: string): void {
    this.query.set(query);
    this.document.getElementById('salles')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  protected clearSearch(): void {
    this.query.set('');
  }
}

/** Minuscules sans accents, pour une recherche tolérante (« reunion » trouve « réunion »). */
function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
