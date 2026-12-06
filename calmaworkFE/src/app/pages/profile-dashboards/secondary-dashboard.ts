import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AuthService } from '../../services/auth.service';
import { Alert } from '../../shared/alert/alert';
import { RoomsGallerySection } from '../../shared/rooms-gallery-section/rooms-gallery-section';
import { ProfileDashboardData, formatDashboardDate } from './profile-dashboard-data';

@Component({
  selector: 'app-secondary-dashboard',
  imports: [RouterLink, MatIconModule, MatProgressSpinnerModule, Alert, RoomsGallerySection],
  providers: [ProfileDashboardData],
  templateUrl: './secondary-dashboard.html',
  styleUrl: './secondary-dashboard.scss',
})
export class SecondaryDashboard {
  private readonly auth = inject(AuthService);
  protected readonly data = inject(ProfileDashboardData);

  protected readonly firstName = computed(() => this.auth.currentUser()?.prenom || this.auth.currentUser()?.nom || '');
  protected readonly upcoming = computed(() => this.data.reservations()?.aVenir.slice(0, 3) ?? []);
  protected readonly waitingAuthorization = computed(
    () => this.data.reservations()?.aVenir.filter((r) => r.statut === 'EN_ATTENTE_AUTORISATION').length ?? 0,
  );
  protected readonly roomCount = computed(() => this.data.rooms()?.length ?? null);
  protected readonly formatDate = formatDashboardDate;

  constructor() {
    this.data.load();
  }
}
