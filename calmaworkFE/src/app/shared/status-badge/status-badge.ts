import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Statuts d'une salle. Les valeurs sont celles du design ; à faire correspondre au modèle des salles. */
export type RoomStatus = 'LIBRE' | 'OCCUPEE' | 'RESERVATION_A_VENIR' | 'DESACTIVEE';

interface StatusStyle {
  label: string;
  icon: string;
  cssClass: string;
}

export const ROOM_STATUS_STYLES: Record<RoomStatus, StatusStyle> = {
  LIBRE: { label: 'Libre', icon: 'check_circle', cssClass: 'free' },
  OCCUPEE: { label: 'Occupée', icon: 'event_busy', cssClass: 'busy' },
  RESERVATION_A_VENIR: { label: 'Réservation à venir', icon: 'schedule', cssClass: 'upcoming' },
  DESACTIVEE: { label: 'Désactivée', icon: 'block', cssClass: 'disabled' },
};

/** Badge de statut : couleur + icône + libellé (jamais la couleur seule). */
@Component({
  selector: 'app-status-badge',
  imports: [MatIconModule],
  templateUrl: './status-badge.html',
  styleUrl: './status-badge.scss',
})
export class StatusBadge {
  readonly status = input.required<RoomStatus>();

  protected readonly style = computed(() => ROOM_STATUS_STYLES[this.status()]);
}
