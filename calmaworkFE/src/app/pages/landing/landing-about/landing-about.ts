import { NgOptimizedImage } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { Salle } from '../../../models/salle.models';
import { OPENING } from '../landing.data';

/** Section « À propos » de la page d'accueil (ancre #a-propos, posée sur l'hôte). */
@Component({
  selector: 'app-landing-about',
  imports: [NgOptimizedImage, MatIconModule],
  templateUrl: './landing-about.html',
  styleUrl: './landing-about.scss',
})
export class LandingAbout {
  readonly rooms = input<Salle[]>([]);
  protected readonly opening = OPENING;
  protected readonly roomTypes = computed(() => new Set(this.rooms().map((room) => room.type)).size);
  protected readonly totalSeats = computed(() => this.rooms().reduce((sum, room) => sum + room.capacite, 0));

  protected pad(hour: number): string {
    return `${String(hour).padStart(2, '0')}h`;
  }
}
