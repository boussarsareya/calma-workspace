import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AuthService } from '../../services/auth.service';
import { Alert } from '../../shared/alert/alert';
import { RoomsGallerySection } from '../../shared/rooms-gallery-section/rooms-gallery-section';
import { ProfileDashboardData, durationMinutes, formatDashboardDate } from './profile-dashboard-data';

function formatHours(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours} h ${remainder} min` : `${hours} h`;
}

@Component({
  selector: 'app-developer-dashboard',
  imports: [RouterLink, MatIconModule, MatProgressSpinnerModule, Alert, RoomsGallerySection],
  providers: [ProfileDashboardData],
  templateUrl: './developer-dashboard.html',
  styleUrl: './developer-dashboard.scss',
})
export class DeveloperDashboard {
  private readonly auth = inject(AuthService);
  protected readonly data = inject(ProfileDashboardData);

  protected readonly firstName = computed(() => this.auth.currentUser()?.prenom || this.auth.currentUser()?.nom || '');
  protected readonly upcoming = computed(() => this.data.reservations()?.aVenir ?? []);
  protected readonly nextSession = computed(() => this.upcoming()[0] ?? null);
  protected readonly individualSessions = computed(
    () => this.upcoming().filter((reservation) => reservation.typeReservation === 'INDIVIDUELLE').length,
  );
  protected readonly teamSessions = computed(
    () => this.upcoming().filter((reservation) => reservation.typeReservation === 'GROUPE').length,
  );
  protected readonly focusTime = computed(() =>
    formatHours(
      this.upcoming()
        .filter((reservation) => reservation.typeReservation === 'INDIVIDUELLE')
        .reduce((total, reservation) => total + durationMinutes(reservation.heureDebut, reservation.heureFin), 0),
    ),
  );
  protected readonly roomCount = computed(() => this.data.rooms()?.length ?? null);
  protected readonly formatDate = formatDashboardDate;

  constructor() {
    this.data.load();
  }
}
