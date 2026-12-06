import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';

import { GerantReservation } from '../../models/gerant-reservation.models';
import {
  STATUT_PAIEMENT_LABELS,
  STATUT_RESERVATION_LABELS,
  StatutPaiement,
  StatutReservation,
} from '../../models/reservation.models';
import { formatMontant } from '../../models/tarif.models';
import { GerantReservationService } from '../../services/gerant-reservation.service';
import { Alert } from '../../shared/alert/alert';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { LoadingState } from '../../shared/loading-state/loading-state';
import { PageHero } from '../../shared/page-hero/page-hero';
import { StatCard } from '../gerant-dashboard/stat-card/stat-card';

type FiltreStatut = 'TOUS' | StatutReservation;
type FiltrePaiement = 'TOUS' | StatutPaiement;

/** US-gérant : tableau de bord de toutes les réservations avec filtres et statistiques. */
@Component({
  selector: 'app-gerant-reservations',
  imports: [
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    RouterLink,
    Alert,
    EmptyState,
    LoadingState,
    PageHero,
    StatCard,
  ],
  templateUrl: './gerant-reservations.html',
  styleUrl: './gerant-reservations.scss',
})
export class GerantReservations {
  private readonly service = inject(GerantReservationService);

  protected readonly reservations = signal<GerantReservation[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly recherche = signal('');
  protected readonly filtreStatut = signal<FiltreStatut>('TOUS');
  protected readonly filtrePaiement = signal<FiltrePaiement>('TOUS');

  protected readonly STATUT_LABELS = STATUT_RESERVATION_LABELS;
  protected readonly PAIEMENT_LABELS = STATUT_PAIEMENT_LABELS;
  protected readonly formatMontant = formatMontant;

  protected readonly statutOptions: { value: FiltreStatut; label: string }[] = [
    { value: 'TOUS', label: 'Tous' },
    { value: 'CONFIRMEE', label: 'Confirmées' },
    { value: 'ANNULEE', label: 'Annulées' },
  ];

  protected readonly paiementOptions: { value: FiltrePaiement; label: string }[] = [
    { value: 'TOUS', label: 'Tous' },
    { value: 'EN_ATTENTE', label: 'En attente' },
    { value: 'PAYE', label: 'Payées' },
  ];

  protected readonly stats = computed(() => {
    const list = this.reservations() ?? [];
    return {
      total: list.length,
      confirmees: list.filter((r) => r.statut === 'CONFIRMEE').length,
      aEncaisser: list.filter((r) => r.statut !== 'ANNULEE' && r.statutPaiement === 'EN_ATTENTE').length,
      payees: list.filter((r) => r.statutPaiement === 'PAYE').length,
    };
  });

  protected readonly reservationsFiltrees = computed(() => {
    const q = this.recherche().toLowerCase().trim();
    const st = this.filtreStatut();
    const sp = this.filtrePaiement();

    return (this.reservations() ?? []).filter((r) => {
      if (st !== 'TOUS' && r.statut !== st) return false;
      if (sp !== 'TOUS' && r.statutPaiement !== sp) return false;
      if (!q) return true;
      return (
        r.salleNom.toLowerCase().includes(q) ||
        r.inscritNom.toLowerCase().includes(q) ||
        r.inscritEmail.toLowerCase().includes(q) ||
        r.date.includes(q)
      );
    });
  });

  protected readonly activeFilterCount = computed(() =>
    (this.filtreStatut() !== 'TOUS' ? 1 : 0) +
    (this.filtrePaiement() !== 'TOUS' ? 1 : 0) +
    (this.recherche().trim() !== '' ? 1 : 0),
  );

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.loadError.set(null);
    this.reservations.set(null);
    this.service.list().subscribe({
      next: (list) => this.reservations.set(list),
      error: () => this.loadError.set('Impossible de charger les réservations.'),
    });
  }

  protected reinitialiserFiltres(): void {
    this.recherche.set('');
    this.filtreStatut.set('TOUS');
    this.filtrePaiement.set('TOUS');
  }
}
