import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { PaiementHistorique } from '../../models/paiement.models';
import { PaiementService } from '../../services/paiement.service';

interface MoisStat {
  label: string;
  mois: string;
  total: number;
  nbTx: number;
  carte: number;
  especes: number;
  enLigne: number;
}

@Component({
  selector: 'app-paiement-rapports',
  imports: [MatIconModule, DecimalPipe],
  templateUrl: './paiement-rapports.html',
  styleUrl:    './paiement-rapports.scss',
})
export class PaiementRapports {
  private readonly svc = inject(PaiementService);

  protected readonly loading = signal(true);
  protected readonly error   = signal<string | null>(null);
  protected readonly all     = signal<PaiementHistorique[]>([]);

  // ── Totaux globaux ─────────────────────────────────────────────────────────
  protected readonly totalGlobal  = computed(() => this.all().reduce((s, p) => s + p.montant, 0));
  protected readonly totalCarte   = computed(() => this.all().filter(p => p.modePaiement === 'CARTE').reduce((s, p) => s + p.montant, 0));
  protected readonly totalEspeces = computed(() => this.all().filter(p => p.modePaiement === 'ESPECES').reduce((s, p) => s + p.montant, 0));
  protected readonly totalEnLigne = computed(() => this.all().filter(p => p.modePaiement === 'EN_LIGNE').reduce((s, p) => s + p.montant, 0));
  protected readonly moyenneParTx = computed(() => this.all().length ? this.totalGlobal() / this.all().length : 0);

  protected readonly pctCarte   = computed(() => this.totalGlobal() > 0 ? Math.round((this.totalCarte()   / this.totalGlobal()) * 100) : 0);
  protected readonly pctEspeces = computed(() => this.totalGlobal() > 0 ? Math.round((this.totalEspeces() / this.totalGlobal()) * 100) : 0);
  protected readonly pctEnLigne = computed(() => this.totalGlobal() > 0 ? Math.round((this.totalEnLigne() / this.totalGlobal()) * 100) : 0);

  // ── Stats par mois ─────────────────────────────────────────────────────────
  protected readonly parMois = computed<MoisStat[]>(() => {
    const map = new Map<string, MoisStat>();
    for (const p of this.all()) {
      const d    = new Date(p.datePaiement);
      const mois = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const lbl  = d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
      if (!map.has(mois)) map.set(mois, { label: lbl, mois, total: 0, nbTx: 0, carte: 0, especes: 0, enLigne: 0 });
      const s = map.get(mois)!;
      s.total   += p.montant;
      s.nbTx    += 1;
      s.carte   += p.modePaiement === 'CARTE'   ? p.montant : 0;
      s.especes += p.modePaiement === 'ESPECES' ? p.montant : 0;
      s.enLigne += p.modePaiement === 'EN_LIGNE' ? p.montant : 0;
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v)
      .slice(-12);
  });

  protected readonly maxMois = computed(() =>
    Math.max(...this.parMois().map(m => m.total), 1),
  );

  constructor() { this.load(); }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.svc.historique().subscribe({
      next: list => { this.all.set(list); this.loading.set(false); },
      error: ()  => { this.error.set('Impossible de charger les données.'); this.loading.set(false); },
    });
  }

  protected barHeight(val: number): number {
    return Math.max((val / this.maxMois()) * 140, 2);
  }

  protected exportCsv(): void {
    const rows = [
      ['Mois', 'Total (DT)', 'Nb transactions', 'Carte (DT)', 'Espèces (DT)', 'En ligne - historique (DT)'].join(','),
      ...this.parMois().map(m => [m.label, m.total.toFixed(2), m.nbTx, m.carte.toFixed(2), m.especes.toFixed(2), m.enLigne.toFixed(2)].join(',')),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = 'rapport-paiements.csv'; a.click();
    URL.revokeObjectURL(url);
  }
}
