import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

import { Salle, TYPE_SALLE_OPTIONS, TypeSalle } from '../../models/salle.models';
import { SalleConsultationService } from '../../services/salle-consultation.service';
import { Alert } from '../../shared/alert/alert';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { LoadingState } from '../../shared/loading-state/loading-state';
import { SalleCard } from './salle-card/salle-card';

/** Minuscules sans accents, pour une recherche tolérante (« zephyr » trouve « Zéphyr »). */
function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/**
 * Catalogue des salles (US07) : salles actives avec capacité, type et équipements, pour les comparer.
 * Filtres côté client (type, texte sur le nom et les équipements) : le catalogue est chargé en une fois.
 */
@Component({
  selector: 'app-salles',
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, Alert, EmptyState, LoadingState, SalleCard],
  templateUrl: './salles.html',
  styleUrl: './salles.scss',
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
