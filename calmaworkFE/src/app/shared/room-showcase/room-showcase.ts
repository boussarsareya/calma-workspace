
import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { Salle } from '../../models/salle.models';
import { RoomPhotoGallery } from '../room-photo-gallery/room-photo-gallery';

@Component({
  selector: 'app-room-showcase',
  imports: [MatIconModule, RoomPhotoGallery],
  templateUrl: './room-showcase.html',
  styleUrl: './room-showcase.scss',
})
export class RoomShowcase {
  readonly room = input.required<Salle>();
}
