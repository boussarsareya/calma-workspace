import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { Salle } from '../../../models/salle.models';
import { Tarif, formatMontant } from '../../../models/tarif.models';
import { RoomPhotoGallery } from '../../../shared/room-photo-gallery/room-photo-gallery';

/** Carte de présentation d'une salle : photo, disponibilité, capacité, usage, prix et action de réservation. */
@Component({
  selector: 'app-room-card',
  imports: [MatIconModule, RouterLink, RoomPhotoGallery],
  templateUrl: './room-card.html',
  styleUrl: './room-card.scss',
})
export class RoomCard {
  readonly room = input.required<Salle>();
  readonly tarif = input<Tarif | null>(null);
  /** Lien de l'action « Réserver » (connexion si visiteur, espace personnel sinon). */
  readonly reserveLink = input('/login');

  protected price(): string {
    const value = this.tarif();
    return value?.configure && value.tarifHoraire !== null
      ? `${formatMontant(value.tarifHoraire, value.devise)} / h`
      : 'Tarif à confirmer';
  }
}
