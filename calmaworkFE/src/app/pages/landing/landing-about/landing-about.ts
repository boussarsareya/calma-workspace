import { NgOptimizedImage } from '@angular/common';
import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { OPENING, ROOMS } from '../landing.data';

/** Section « À propos » de la page d'accueil (ancre #a-propos, posée sur l'hôte). */
@Component({
  selector: 'app-landing-about',
  imports: [NgOptimizedImage, MatIconModule],
  templateUrl: './landing-about.html',
  styleUrl: './landing-about.scss',
})
export class LandingAbout {
  protected readonly opening = OPENING;
  protected readonly roomTypes = ROOMS.length;
  protected readonly totalSeats = ROOMS.reduce((sum, room) => sum + room.capacity, 0);

  protected pad(hour: number): string {
    return `${String(hour).padStart(2, '0')}h`;
  }
}
