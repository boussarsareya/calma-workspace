import { NgOptimizedImage } from '@angular/common';
import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { RoomOffer } from '../landing.data';

/** Carte de présentation d'une salle : photo, disponibilité, capacité, usage, prix et action de réservation. */
@Component({
  selector: 'app-room-card',
  imports: [NgOptimizedImage, MatIconModule, RouterLink],
  templateUrl: './room-card.html',
  styleUrl: './room-card.scss',
})
export class RoomCard {
  readonly room = input.required<RoomOffer>();
  /** Lien de l'action « Réserver » (connexion si visiteur, espace personnel sinon). */
  readonly reserveLink = input('/login');
}
