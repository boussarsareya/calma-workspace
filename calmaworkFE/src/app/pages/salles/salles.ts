import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { Salle, TYPE_SALLE_OPTIONS, TypeSalle } from '../../models/salle.models';
import { SalleConsultationService } from '../../services/salle-consultation.service';
import { Alert } from '../../shared/alert/alert';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { LoadingState } from '../../shared/loading-state/loading-state';
import { PageHero } from '../../shared/page-hero/page-hero';
import { StatCard } from '../gerant-dashboard/stat-card/stat-card';
import { SalleCard } from './salle-card/salle-card';

/** Minuscules sans accents, pour une recherche tolérante (« zephyr » trouve « Zéphyr »). */
function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/**
 * Catalogue des salles (US07) : salles actives avec capacité, type et équipements, pour les comparer.
 * Filtres côté client (type, texte sur le nom et les équipements) : le catalogue est chargé en une fois.
 * Design de l'espace gérant (bandeau, chiffres, barre de filtres, cartes), toujours en palette claire.
 */
@Component({
  selector: 'app-salles',
  imports: [MatIconModule, RouterLink, Alert, EmptyState, LoadingState, PageHero, StatCard, SalleCard],
  templateUrl: './salles.html',
  styleUrl: './salles.scss',
  host: { class: 'theme-light cw-page' },
})
export class Salles {
  private readonly consultation = inject(SalleConsultationService);

  protected readonly types = TYPE_SALLE_OPTIONS;

  /** null = chargement en cours. */
  protected readonly salles = signal<Salle[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly texte = signal('');
  protected readonly type = signal<TypeSalle | ''>('');

  protected readonly filtrees = computed(() => {
    const salles = this.salles() ?? [];
    const texte = normaliser(this.texte());
    const type = this.type();
    return salles.filter(
      (s) =>
        (!type || s.type === type) &&
        (!texte ||
          normaliser(s.nom).includes(texte) ||
          s.equipements.some((e) => normaliser(e.nom).includes(texte))),
    );
  });

  protected readonly filtresActifs = computed(() => this.texte().trim() !== '' || this.type() !== '');

  /** Chiffres du catalogue, calculés sur les salles réellement chargées (null pendant le chargement). */
  protected readonly stats = computed(() => {
    const salles = this.salles();
    if (salles === null) {
      return null;
    }
    return {
      salles: salles.length,
      types: new Set(salles.map((s) => s.type)).size,
      capacite: salles.reduce((max, s) => Math.max(max, s.capacite), 0),
      equipements: new Set(salles.flatMap((s) => s.equipements.map((e) => e.id))).size,
    };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set(null);
    this.salles.set(null);
    this.consultation.listSalles().subscribe({
      next: (salles) => this.salles.set(salles),
      error: () => {
        this.salles.set([]);
        this.error.set('Impossible de charger le catalogue des salles. Vérifiez votre connexion puis réessayez.');
      },
    });
  }

  protected onTexte(event: Event): void {
    this.texte.set((event.target as HTMLInputElement).value);
  }

  protected onType(event: Event): void {
    this.type.set((event.target as HTMLSelectElement).value as TypeSalle | '');
  }

  protected resetFiltres(): void {
    this.texte.set('');
    this.type.set('');
  }
}
