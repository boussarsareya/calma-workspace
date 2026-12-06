import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { SuiviRapport } from '../../models/suivi-rapport.models';
import { SuiviRapportService } from '../../services/suivi-rapport.service';

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Rapport d'activité de l'agent de suivi sur une période, avec export CSV. */
@Component({
  selector: 'app-suivi-rapports',
  imports: [FormsModule, MatIconModule],
  templateUrl: './suivi-rapports.html',
  styleUrl: './suivi-rapports.scss',
})
export class SuiviRapports {
  private readonly service = inject(SuiviRapportService);
  private readonly destroyRef = inject(DestroyRef);

  protected debut = iso(new Date(Date.now() - 6 * 86_400_000));
  protected fin = iso(new Date());
  protected readonly rapport = signal<SuiviRapport | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.charger();
  }

  protected periode(jours: number): void {
    this.fin = iso(new Date());
    this.debut = iso(new Date(Date.now() - (jours - 1) * 86_400_000));
    this.charger();
  }

  protected charger(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.rapport(this.debut, this.fin).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.rapport.set(r); this.loading.set(false); },
      error: (e) => {
        this.error.set(e?.error?.fieldErrors?.[0]?.message ?? e?.error?.message ?? 'Impossible de charger le rapport.');
        this.loading.set(false);
      },
    });
  }

  protected largeur(valeur: number, max: number): number {
    return max > 0 ? Math.round((valeur / max) * 100) : 0;
  }

  protected maxJour(r: SuiviRapport): number {
    return Math.max(1, ...r.parJour.map((j) => j.reservations));
  }

  protected exporter(): void {
    const r = this.rapport();
    if (!r) return;
    const lignes = [
      ['Salle', 'Réservations', 'Heures réservées', 'Arrivées', 'Absents'],
      ...r.parSalle.map((s) => [s.salleNom, s.reservations, s.heuresReservees, s.arrivees, s.absents]),
      [],
      ['Date', 'Réservations', 'Arrivées', 'Absents'],
      ...r.parJour.map((j) => [j.date, j.reservations, j.arrivees, j.absents]),
    ];
    const csv = lignes.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `rapport-suivi-${r.debut}-${r.fin}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
