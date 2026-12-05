import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { Salle } from '../../../models/salle.models';
import { RoomPhotoGallery } from '../../../shared/room-photo-gallery/room-photo-gallery';
import { OPENING } from '../landing.data';

/** Section « À propos » de la page d'accueil (ancre #a-propos, posée sur l'hôte). */
@Component({
  selector: 'app-landing-about',
  imports: [MatIconModule, RoomPhotoGallery],
  templateUrl: './landing-about.html',
  styleUrl: './landing-about.scss',
})
export class LandingAbout {
  readonly rooms = input<Salle[]>([]);
  protected readonly opening = OPENING;
  protected readonly featuredRoom = computed(
    () => this.rooms().find((room) => room.photos.length > 0) ?? this.rooms()[0] ?? null,
  );
  protected readonly roomTypes = computed(() => new Set(this.rooms().map((room) => room.type)).size);
  protected readonly totalSeats = computed(() => this.rooms().reduce((sum, room) => sum + room.capacite, 0));

  protected pad(hour: number): string {
    return `${String(hour).padStart(2, '0')}h`;
  }
}
