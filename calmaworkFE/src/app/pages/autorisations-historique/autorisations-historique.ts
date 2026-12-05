import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';

import {
  AutorisationHistorique,
  StatutAutorisation,
  statutHistorique,
} from '../../models/autorisation.models';
import { AutorisationService } from '../../services/autorisation.service';
import { Alert } from '../../shared/alert/alert';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { LoadingState } from '../../shared/loading-state/loading-state';
import { PageHero } from '../../shared/page-hero/page-hero';

type FiltreStatut = 'TOUS' | StatutAutorisation;

/**
 * US2 : historique des demandes d'autorisation parentale, à titre informatif uniquement.
 * Élève : ses propres demandes. Gérant (data.espace = 'gerant') : toutes les demandes.
 * Aucune action possible : seule la page publique du parent enregistre une décision.
 */
@Component({
  selector: 'app-autorisations-historique',
  imports: [MatIconModule, Alert, EmptyState, LoadingState, PageHero],
  templateUrl: './autorisations-historique.html',
  styleUrl: './autorisations-historique.scss',
})
export class AutorisationsHistorique {
  private readonly autorisationService = inject(AutorisationService);
  protected readonly espaceGerant = inject(ActivatedRoute).snapshot.data['espace'] === 'gerant';

  protected readonly demandes = signal<AutorisationHistorique[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly recherche = signal('');
  protected readonly filtreStatut = signal<FiltreStatut>('TOUS');
  protected readonly filtreDate = signal('');

  protected readonly statutHistorique = statutHistorique;
  protected readonly statutOptions: { value: FiltreStatut; label: string }[] = [
    { value: 'TOUS', label: 'Tous' },
    { value: 'EN_ATTENTE', label: 'En attente' },
    { value: 'APPROUVEE', label: 'Acceptées' },
    { value: 'REFUSEE', label: 'Refusées' },
    { value: 'EXPIREE', label: 'Expirées' },
    { value: 'CRENEAU_INDISPONIBLE', label: 'Créneau indisponible' },
  ];

  protected readonly demandesFiltrees = computed(() => {
    const q = this.recherche().trim().toLowerCase();
    const statut = this.filtreStatut();
    const date = this.filtreDate();
    return (this.demandes() ?? []).filter(
      (d) =>
        (statut === 'TOUS' || d.statut === statut) &&
        (!date || d.date === date) &&
        (!q || `${d.enfantPrenom} ${d.enfantNom} ${d.salleNom}`.toLowerCase().includes(q)),
    );
  });

  protected readonly stats = computed(() => {
    const liste = this.demandes() ?? [];
    return {
      total: liste.length,
      enAttente: liste.filter((d) => d.statut === 'EN_ATTENTE').length,
      acceptees: liste.filter((d) => d.statut === 'APPROUVEE').length,
      autres: liste.filter((d) => d.statut !== 'EN_ATTENTE' && d.statut !== 'APPROUVEE').length,
    };
  });

  protected readonly filtresActifs = computed(
    () => !!this.recherche() || this.filtreStatut() !== 'TOUS' || !!this.filtreDate(),
  );

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.loadError.set(null);
    this.demandes.set(null);
    const source: Observable<AutorisationHistorique[]> = this.espaceGerant
      ? this.autorisationService.historiqueGerant()
      : this.autorisationService.historiqueEleve();
    source.subscribe({
      next: (liste) => this.demandes.set(liste),
      error: (err) =>
        this.loadError.set(
          err.status === 0
            ? 'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.'
            : 'Impossible de charger l\'historique des autorisations.',
        ),
    });
  }

  protected reinitialiserFiltres(): void {
    this.recherche.set('');
    this.filtreStatut.set('TOUS');
    this.filtreDate.set('');
  }

  /** « 2030-03-15 » -> « 15/03/2030 ». */
  protected formatDate(iso: string): string {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  /** « 2030-03-15T09:30:00 » -> « 15/03/2030 à 09:30 ». */
  protected formatDateHeure(iso: string | null): string {
    if (!iso) return '—';
    const [date, heure] = iso.split('T');
    return `${this.formatDate(date)} à ${heure.slice(0, 5)}`;
  }
}
