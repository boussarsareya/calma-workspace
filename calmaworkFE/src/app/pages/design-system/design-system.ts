import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';

import { ConfirmDialogService } from '../../services/confirm-dialog.service';
import { NotificationService } from '../../services/notification.service';
import { Alert } from '../../shared/alert/alert';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { LoadingState } from '../../shared/loading-state/loading-state';
import { ROOM_STATUS_STYLES, RoomStatus, StatusBadge } from '../../shared/status-badge/status-badge';

interface DemoRoom {
  name: string;
  type: string;
  capacity: number;
  status: RoomStatus;
  equipment: string[];
}

/**
 * Page de référence visuelle (route /design-system, non liée dans la navigation) :
 * montre chaque composant et sert de modèle de balisage pour les pages des salles.
 * Les données ci-dessous sont fictives.
 */
@Component({
  selector: 'app-design-system',
  imports: [
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatTableModule,
    Alert,
    EmptyState,
    LoadingState,
    StatusBadge,
  ],
  templateUrl: './design-system.html',
  styleUrl: './design-system.scss',
})
export class DesignSystem {
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);

  protected readonly statuses = Object.keys(ROOM_STATUS_STYLES) as RoomStatus[];
  protected readonly columns = ['name', 'type', 'capacity', 'status', 'actions'];

  protected readonly rooms = signal<DemoRoom[]>([
    { name: 'Salle Atlas', type: 'Salle de réunion', capacity: 8, status: 'LIBRE', equipment: ['Wi-Fi', 'Écran', 'Tableau blanc'] },
    { name: 'Salle Brume', type: 'Espace de révision', capacity: 12, status: 'OCCUPEE', equipment: ['Wi-Fi', 'Prises électriques'] },
    { name: 'Salle Cèdre', type: 'Salle de réunion', capacity: 6, status: 'RESERVATION_A_VENIR', equipment: ['Wi-Fi', 'Visioconférence'] },
    { name: 'Salle Dune', type: 'Espace collaboratif', capacity: 20, status: 'DESACTIVEE', equipment: ['Wi-Fi'] },
  ]);

  protected deleteRoom(room: DemoRoom): void {
    this.confirmDialog
      .confirm({
        title: 'Supprimer la salle ?',
        message: `La salle « ${room.name} » sera définitivement supprimée. Cette action est irréversible.`,
        confirmLabel: 'Supprimer',
        destructive: true,
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.rooms.update((rooms) => rooms.filter((r) => r !== room));
          this.notifications.success(`La salle « ${room.name} » a été supprimée.`);
        }
      });
  }

  protected notify(type: 'success' | 'error' | 'warning' | 'info'): void {
    const messages = {
      success: 'Enregistrement réussi.',
      error: 'Une erreur est survenue. Réessayez.',
      warning: 'Cette salle sera bientôt indisponible.',
      info: 'Les disponibilités sont mises à jour toutes les minutes.',
    };
    this.notifications[type](messages[type]);
  }
}
