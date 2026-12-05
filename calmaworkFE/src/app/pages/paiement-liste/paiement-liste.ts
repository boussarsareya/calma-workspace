import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { PaiementHistorique, ModePaiement } from '../../models/paiement.models';
import { PaiementService } from '../../services/paiement.service';

type SortField = 'date' | 'montant' | 'salle' | 'client';
type SortDir   = 'asc' | 'desc';

@Component({
  selector: 'app-paiement-liste',
  imports: [MatIconModule, RouterLink, FormsModule, DecimalPipe],
  templateUrl: './paiement-liste.html',
  styleUrl:    './paiement-liste.scss',
})
export class PaiementListe {
  private readonly svc = inject(PaiementService);

  protected readonly loading    = signal(true);
  protected readonly error      = signal<string | null>(null);
  protected readonly all        = signal<PaiementHistorique[]>([]);
  protected readonly recherche  = signal('');
  protected readonly filterMode = signal<ModePaiement | ''>('');
  protected readonly expandedId = signal<number | null>(null);
  protected readonly sortField  = signal<SortField>('date');
  protected readonly sortDir    = signal<SortDir>('desc');

  protected readonly filtered = computed(() => {
    const q    = this.recherche().toLowerCase();
    const mode = this.filterMode();
    let list   = this.all();

    if (q) {
      list = list.filter(p =>
        p.referenceRecu.toLowerCase().includes(q)  ||
        p.salleNom.toLowerCase().includes(q)        ||
        p.inscritNom.toLowerCase().includes(q)      ||
        p.inscritEmail.toLowerCase().includes(q),
      );
    }
    if (mode) {
      list = list.filter(p => p.modePaiement === mode);
    }

    const f = this.sortField();
    const d = this.sortDir() === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (f === 'date')    return d * (new Date(a.datePaiement).getTime() - new Date(b.datePaiement).getTime());
      if (f === 'montant') return d * (a.montant - b.montant);
      if (f === 'salle')   return d * a.salleNom.localeCompare(b.salleNom);
      if (f === 'client')  return d * a.inscritNom.localeCompare(b.inscritNom);
      return 0;
    });
  });

  protected readonly total = computed(() =>
    this.filtered().reduce((s, p) => s + p.montant, 0),
  );

  protected readonly countCarte   = computed(() => this.filtered().filter(p => p.modePaiement === 'CARTE').length);
  protected readonly countEspeces = computed(() => this.filtered().filter(p => p.modePaiement === 'ESPECES').length);

  constructor() { this.load(); }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.svc.historique().subscribe({
      next: list => { this.all.set(list); this.loading.set(false); },
      error: ()  => { this.error.set('Impossible de charger les paiements.'); this.loading.set(false); },
    });
  }

  protected toggleExpand(id: number): void {
    this.expandedId.update(cur => cur === id ? null : id);
  }

  protected setSort(field: SortField): void {
    if (this.sortField() === field) {
      this.sortDir.update(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortField.set(field);
      this.sortDir.set('desc');
    }
  }

  protected downloadPdf(p: PaiementHistorique): void {
    this.svc.recuPdf(p.paiementId).subscribe(blob => {
      const url = URL.createObjectURL(blob);
      const a   = document.createElement('a');
      a.href     = url;
      a.download = `recu-${p.referenceRecu}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  protected exportCsv(): void {
    const rows = [
      ['Référence', 'Date', 'Client', 'Email', 'Salle', 'Montant', 'Devise', 'Méthode'].join(','),
      ...this.filtered().map(p => [
        p.referenceRecu,
        p.datePaiement,
        `"${p.inscritNom}"`,
        p.inscritEmail,
        `"${p.salleNom}"`,
        p.montant,
        p.devise,
        p.modePaiement,
      ].join(',')),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'paiements.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  protected formatDate(d: string): string {
    return new Date(d).toLocaleDateString('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
    }) + ' ' + new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  protected initiales(nom: string): string {
    const p = nom.trim().split(/\s+/);
    return p.length >= 2 ? (p[0][0] + p[1][0]).toUpperCase() : nom.substring(0, 2).toUpperCase();
  }
}
