import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { forkJoin } from 'rxjs';

import {
  NotificationItem,
  NotificationStats,
} from '../../models/notification.models';
import { NotificationApiService } from '../../services/notification-api.service';

@Component({
  selector: 'app-gerant-notifications',
  imports: [DatePipe, FormsModule, MatIconModule],
  templateUrl: './gerant-notifications.html',
  styleUrl: './gerant-notifications.scss',
})
export class GerantNotifications {
  private readonly service = inject(NotificationApiService);

  protected readonly stats = signal<NotificationStats | null>(null);
  protected readonly notifications = signal<NotificationItem[]>([]);
  protected readonly statusFilter = signal('');
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      stats: this.service.managerStats(),
      notifications: this.service.managerNotifications(this.statusFilter()),
    }).subscribe({
      next: (data) => {
        this.stats.set(data.stats);
        this.notifications.set(data.notifications);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger la l’historique des notifications.');
        this.loading.set(false);
      },
    });
  }

  protected filterChanged(status: string): void {
    this.statusFilter.set(status);
    this.loadHistory();
  }

  protected retry(item: NotificationItem): void {
    this.service.retry(item.id).subscribe({
      next: () => {
        this.success.set('La notification a été remise en file sans créer de nouvel enregistrement.');
        this.load();
      },
      error: () => this.error.set('Cette notification ne peut pas être relancée dans son état actuel.'),
    });
  }

  protected labelStatus(status: NotificationItem['status']): string {
    return {
      PENDING: 'En attente',
      PROCESSING: 'En cours',
      SENT: 'Envoyée',
      FAILED: 'Échec',
      CANCELLED: 'Annulée',
    }[status];
  }

  private loadHistory(): void {
    this.service.managerNotifications(this.statusFilter()).subscribe({
      next: (items) => this.notifications.set(items),
      error: () => this.error.set('Impossible de charger l’historique des notifications.'),
    });
  }
}
