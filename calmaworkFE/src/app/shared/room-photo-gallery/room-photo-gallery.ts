import { Component, computed, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { SallePhoto } from '../../models/salle.models';
import { sallePhotoUrl } from '../../models/salle-photo-url';

@Component({
  selector: 'app-room-photo-gallery',
  imports: [MatIconModule],
  templateUrl: './room-photo-gallery.html',
  styleUrl: './room-photo-gallery.scss',
})
export class RoomPhotoGallery {
  readonly roomName = input('Salle');
  readonly photos = input<SallePhoto[]>([]);
  readonly compact = input(false);

  protected readonly activeIndex = signal<number | null>(null);
  protected readonly currentIndex = computed(() => {
    const photos = this.photos();
    const selected = this.activeIndex();
    if (selected !== null) {
      return Math.min(selected, Math.max(photos.length - 1, 0));
    }
    const principal = photos.findIndex((photo) => photo.principale);
    return principal >= 0 ? principal : 0;
  });
  protected readonly activePhoto = computed(() => this.photos()[this.currentIndex()] ?? null);
  protected readonly imageUrl = sallePhotoUrl;
  protected readonly fullscreen = signal(false);

  protected previous(): void {
    const count = this.photos().length;
    if (count > 1) {
      this.activeIndex.set((this.currentIndex() + count - 1) % count);
    }
  }

  protected next(): void {
    const count = this.photos().length;
    if (count > 1) {
      this.activeIndex.set((this.currentIndex() + 1) % count);
    }
  }

  protected select(index: number): void {
    this.activeIndex.set(index);
  }
}
