import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { Salle } from '../../models/salle.models';
import { Alert } from '../alert/alert';
import { RoomShowcase } from '../room-showcase/room-showcase';

@Component({
  selector: 'app-rooms-gallery-section',
  imports: [RouterLink, MatIconModule, MatProgressSpinnerModule, Alert, RoomShowcase],
  templateUrl: './rooms-gallery-section.html',
  styleUrl: './rooms-gallery-section.scss',
})
export class RoomsGallerySection {
  readonly title = input('Salles disponibles');
  readonly rooms = input<Salle[] | null>(null);
  readonly error = input(false);
  readonly retry = output<void>();
}
