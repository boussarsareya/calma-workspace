import { Component, afterNextRender, computed, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { OPENING } from '../landing.data';
import { Salle, SallePhoto } from '../../../models/salle.models';
import { sallePhotoUrl } from '../../../models/salle-photo-url';

/** Forme du cadre de la photo principale (coordonnées relatives 0-1), partagée par le masque et le contour. */
export const HERO_FRAME_PATH =
  'M0.30,0.02 C0.42,0.00 0.55,0.03 0.68,0.01 L0.95,0.00 C0.98,0.00 1,0.02 1,0.05 L1,0.80 ' +
  'C0.93,0.93 0.80,0.99 0.62,0.99 L0.11,0.99 C0.04,0.99 0.00,0.92 0.03,0.84 C0.07,0.74 0.13,0.70 0.10,0.58 ' +
  'C0.07,0.46 0.02,0.40 0.08,0.27 C0.13,0.15 0.19,0.04 0.30,0.02 Z';

/** Hero de la page d'accueil : titre, accroche, actions, preuve sociale et photo dans un cadre organique. */
@Component({
  selector: 'app-landing-hero',
  imports: [MatIconModule, RouterLink],
  templateUrl: './landing-hero.html',
  styleUrl: './landing-hero.scss',
  host: { class: 'brand-ui' },
})
export class LandingHero {
  /** Destination de « Réserver une salle ». */
  readonly reserveLink = input('/login');
  readonly featuredRoom = input<Salle | null>(null);
  readonly roomCount = input<number | null>(null);
  readonly totalCapacity = input<number | null>(null);

  protected readonly framePath = HERO_FRAME_PATH;
  protected readonly opening = OPENING;
  protected readonly featuredPhoto = computed<SallePhoto | null>(() => {
    const photos = this.featuredRoom()?.photos ?? [];
    return photos.find((photo) => photo.principale) ?? photos[0] ?? null;
  });
  protected readonly imageUrl = sallePhotoUrl;

  /** null tant que la page n'est pas affichée dans le navigateur (l'heure du prérendu serait fausse). */
  protected readonly isOpenNow = signal<boolean | null>(null);

  constructor() {
    afterNextRender(() => {
      const hour = new Date().getHours();
      this.isOpenNow.set(hour >= OPENING.open && hour < OPENING.close);
    });
  }

  protected pad(hour: number): string {
    return `${String(hour).padStart(2, '0')}h`;
  }
}
