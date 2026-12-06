import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { Salle } from '../../models/salle.models';
import { formatMontant, Tarif } from '../../models/tarif.models';
import { AuthService } from '../../services/auth.service';
import { PublicCatalogueService } from '../../services/public-catalogue.service';
import { Alert } from '../../shared/alert/alert';
import { Logo } from '../../shared/logo/logo';
import { BENEFITS, STEPS } from './landing.data';
import { LandingAbout } from './landing-about/landing-about';
import { LandingHero } from './landing-hero/landing-hero';
import { RoomCard } from './room-card/room-card';
import { SiteFooter } from './site-footer/site-footer';
import { SiteHeader } from './site-header/site-header';

/** Page d'accueil publique de Calma WorkSpace (vitrine), avec son propre en-tête et pied de page. */
@Component({
  selector: 'app-landing',
  imports: [MatIconModule, RouterLink, Logo, LandingAbout, LandingHero, RoomCard, SiteFooter, SiteHeader, Alert],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
  host: { class: 'brand-ui' },
})
export class Landing {
  private readonly document = inject(DOCUMENT);
  private readonly catalogue = inject(PublicCatalogueService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly isAuthenticated = inject(AuthService).isAuthenticated;

  protected readonly benefits = BENEFITS;
  protected readonly steps = STEPS;
  protected readonly rooms = signal<Salle[] | null>(null);
  protected readonly tariffs = signal<Tarif[] | null>(null);
  protected readonly roomsError = signal(false);
  protected readonly tariffsError = signal(false);
  protected readonly featuredRoom = computed(
    () => this.rooms()?.find((room) => room.photos.length > 0) ?? this.rooms()?.[0] ?? null,
  );
  protected readonly roomTypes = computed(() => new Set((this.rooms() ?? []).map((room) => room.type)).size);
  protected readonly totalSeats = computed(() => this.rooms()?.reduce((total, room) => total + room.capacite, 0) ?? null);

  /** Destination des actions de réservation : connexion pour un visiteur, espace personnel sinon. */
  protected readonly reserveLink = computed(() => (this.isAuthenticated() ? '/accueil' : '/login'));
  protected readonly joinLink = computed(() => (this.isAuthenticated() ? '/accueil' : '/register'));

  protected readonly query = signal('');
  protected readonly filteredRooms = computed<Salle[] | null>(() => {
    const rooms = this.rooms();
    if (!rooms) {
      return null;
    }
    const q = normalize(this.query());
    if (!q) {
      return rooms;
    }
    return rooms.filter((room) =>
      normalize([room.nom, room.typeLibelle, ...room.equipements.map((item) => item.nom), `${room.capacite}`].join(' ')).includes(q),
    );
  });

  constructor() {
    this.loadCatalogue();
  }

  protected loadCatalogue(): void {
    this.roomsError.set(false);
    this.catalogue.listSalles().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rooms) => this.rooms.set(rooms),
      error: () => this.roomsError.set(true),
    });
    this.tariffsError.set(false);
    this.catalogue.listTarifs().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (tariffs) => this.tariffs.set(tariffs),
      error: () => this.tariffsError.set(true),
    });
  }

  protected tarifPour(room: Salle): Tarif | null {
    return this.tariffs()?.find((tariff) => tariff.typeSalle === room.type) ?? null;
  }

  protected tarifHoraire(room: Salle): string {
    const tariff = this.tarifPour(room);
    return tariff?.configure && tariff.tarifHoraire !== null
      ? `${formatMontant(tariff.tarifHoraire, tariff.devise)} / h`
      : 'Tarif à confirmer';
  }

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
