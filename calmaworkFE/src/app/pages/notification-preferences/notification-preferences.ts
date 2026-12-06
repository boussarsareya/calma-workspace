import { Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { NotificationPreferences } from '../../models/notification.models';
import { NotificationApiService } from '../../services/notification-api.service';

@Component({
  selector: 'app-notification-preferences',
  imports: [MatIconModule],
  templateUrl: './notification-preferences.html',
  styleUrl: './notification-preferences.scss',
})
export class NotificationPreferencesPage {
  private readonly service = inject(NotificationApiService);

  protected readonly preferences = signal<NotificationPreferences | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal(false);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.service.preferences().subscribe({
      next: (value) => {
        this.preferences.set(value);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger vos préférences de notification.');
        this.loading.set(false);
      },
    });
  }

  protected setPreference(key: keyof NotificationPreferences, value: boolean): void {
    const current = this.preferences();
    if (current) this.preferences.set({ ...current, [key]: value });
  }

  protected save(): void {
    const current = this.preferences();
    if (!current || this.saving()) return;
    this.saving.set(true);
    this.error.set(null);
    this.success.set(false);
    this.service.updatePreferences(current).subscribe({
      next: (saved) => {
        this.preferences.set(saved);
        this.success.set(true);
        this.saving.set(false);
      },
      error: () => {
        this.error.set('Vos préférences n’ont pas pu être enregistrées. Réessayez.');
        this.saving.set(false);
      },
    });
  }
}
