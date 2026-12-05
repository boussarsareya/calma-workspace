import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AuthService } from '../../services/auth.service';
import { Alert } from '../../shared/alert/alert';
import { RoomsGallerySection } from '../../shared/rooms-gallery-section/rooms-gallery-section';
import { ProfileDashboardData, formatDashboardDate } from './profile-dashboard-data';

@Component({
  selector: 'app-entrepreneur-dashboard',
  imports: [RouterLink, MatIconModule, MatProgressSpinnerModule, Alert, RoomsGallerySection],
  providers: [ProfileDashboardData],
  templateUrl: './entrepreneur-dashboard.html',
  styleUrl: './entrepreneur-dashboard.scss',
})
export class EntrepreneurDashboard {
  private readonly auth = inject(AuthService);
  protected readonly data = inject(ProfileDashboardData);

  protected readonly firstName = computed(() => this.auth.currentUser()?.prenom || this.auth.currentUser()?.nom || '');
  protected readonly upcoming = computed(() => this.data.reservations()?.aVenir ?? []);
  protected readonly meetings = computed(() => this.upcoming().filter((reservation) => reservation.typeReservation === 'GROUPE'));
  protected readonly participants = computed(
    () => this.meetings().reduce((total, reservation) => total + reservation.nombreParticipants, 0),
  );
  protected readonly unpaid = computed(() => this.upcoming().filter((reservation) => reservation.statutPaiement === 'EN_ATTENTE'));
  protected readonly unpaidAmount = computed(() => {
    const unpaid = this.unpaid();
    const amounts = unpaid.flatMap((reservation) => reservation.montantTotal === null ? [] : [reservation.montantTotal]);
    return amounts.length === unpaid.length ? amounts.reduce((total, amount) => total + amount, 0) : null;
  });
  protected readonly roomCount = computed(() => this.data.rooms()?.length ?? null);
  protected readonly formatDate = formatDashboardDate;

  constructor() {
    this.data.load();
  }

  protected formatAmount(amount: number | null): string {
    if (amount === null) {
      return 'Montant à confirmer';
    }
    return `${amount.toLocaleString('fr-TN', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} TND`;
  }
}
