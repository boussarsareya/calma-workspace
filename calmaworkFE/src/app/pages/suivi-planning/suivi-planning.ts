import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { interval, Subscription } from 'rxjs';

import { PlanningService } from '../../services/planning.service';
import {
  OCCUPATION_LABELS, PROFIL_LABELS,
  PlanningCreneau, SalleOccupation, SallePlanning,
} from '../../models/planning.models';

type OccupStatut = 'OCCUPEE' | 'RESERVATION_A_VENIR' | 'LIBRE';

interface ModalData {
  reservationId: number;
  salleNom: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  typeReservation: string;
  inscritNom: string;
  inscritEmail: string;
  inscritProfil: string | null;
  nombreParticipants: number;
  statutPaiement: string;
  statut: OccupStatut;
}

const TIME_SLOTS = [
  { start: '08:00', end: '10:00', label: '08:00 – 10:00' },
  { start: '10:00', end: '12:00', label: '10:00 – 12:00' },
  { start: '12:00', end: '14:00', label: '12:00 – 14:00' },
  { start: '14:00', end: '16:00', label: '14:00 – 16:00' },
  { start: '16:00', end: '18:00', label: '16:00 – 18:00' },
  { start: '18:00', end: '20:00', label: '18:00 – 20:00' },
] as const;

@Component({
  selector: 'app-suivi-planning',
  imports: [FormsModule, RouterLink, MatIconModule, NgOptimizedImage],
  templateUrl: './suivi-planning.html',
  styleUrl: './suivi-planning.scss',
})
export class SuiviPlanning implements OnDestroy {
  private readonly planningService = inject(PlanningService);

  protected readonly OCCUPATION_LABELS = OCCUPATION_LABELS;
  protected readonly PROFIL_LABELS     = PROFIL_LABELS;
  protected readonly TIME_SLOTS        = TIME_SLOTS;

  // ── Date ──────────────────────────────────────────────────────────────────
  protected selectedDate = new Date().toISOString().slice(0, 10);
  protected readonly todayFormatted = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  // ── Data ──────────────────────────────────────────────────────────────────
  protected readonly planningData   = signal<SallePlanning[] | null>(null);
  protected readonly occupationData = signal<SalleOccupation[] | null>(null);
  protected readonly error          = signal<string | null>(null);
  protected readonly lastRefresh    = signal<string | null>(null);
  protected readonly loading        = signal(true);

  // ── Filters ───────────────────────────────────────────────────────────────
  protected readonly filterSalle  = signal('');
  protected readonly searchQuery  = signal(inject(ActivatedRoute).snapshot.queryParamMap.get('q') ?? '');
  protected readonly filterStatut = signal('');
  protected readonly filterType   = signal('');

  // ── Modal ──────────────────────────────────────────────────────────────────
  protected readonly modal = signal<ModalData | null>(null);

  // ── Auto-refresh ──────────────────────────────────────────────────────────
  private refreshSub?: Subscription;

  // ── Occupation stats ──────────────────────────────────────────────────────
  protected readonly totalSalles    = computed(() =>
    this.occupationData()?.length ?? (this.planningData()?.length ?? 0),
  );
  protected readonly sallesLibres   = computed(() =>
    this.occupationData()?.filter(s => s.statut === 'LIBRE').length ?? 0,
  );
  protected readonly sallesOccupees = computed(() =>
    this.occupationData()?.filter(s => s.statut === 'OCCUPEE').length ?? 0,
  );
  protected readonly aVenir         = computed(() =>
    this.occupationData()?.filter(s => s.statut === 'RESERVATION_A_VENIR').length ?? 0,
  );
  protected readonly tauxOccupation = computed(() =>
    this.totalSalles() > 0 ? Math.round((this.sallesOccupees() / this.totalSalles()) * 100) : 0,
  );

  // ── Donut ─────────────────────────────────────────────────────────────────
  private readonly circ = 282.7;
  protected readonly donutLibreDash      = computed(() =>
    this.donutDash(this.sallesLibres(),   this.totalSalles(), this.circ),
  );
  protected readonly donutAVenirDash     = computed(() =>
    this.donutDash(this.aVenir(),         this.totalSalles(), this.circ),
  );
  protected readonly donutOccupeesDash   = computed(() =>
    this.donutDash(this.sallesOccupees(), this.totalSalles(), this.circ),
  );
  protected readonly donutAVenirOffset   = computed(() =>
    -(this.sallesLibres() / Math.max(this.totalSalles(), 1)) * this.circ,
  );
  protected readonly donutOccupeesOffset = computed(() =>
    -((this.sallesLibres() + this.aVenir()) / Math.max(this.totalSalles(), 1)) * this.circ,
  );

  // ── Line chart ─────────────────────────────────────────────────────────────
  protected readonly lineChartData = computed<number[]>(() => {
    const salles = this.planningData() ?? [];
    if (salles.length === 0) return TIME_SLOTS.map(() => 0);
    return TIME_SLOTS.map(slot => {
      const occ = salles.filter(s => s.creneaux.some(c => {
        const c1 = this.toMin(c.heureDebut), c2 = this.toMin(c.heureFin);
        const s1 = this.toMin(slot.start),   s2 = this.toMin(slot.end);
        return c1 < s2 && c2 > s1;
      })).length;
      return Math.round((occ / salles.length) * 100);
    });
  });

  // SVG coords: viewBox 0 0 260 110, chart area OX=38 OY=10 W=217 H=75
  private readonly CHART = { OX: 38, OY: 10, W: 217, H: 75 } as const;

  protected readonly lineChartPath = computed(() => {
    const data = this.lineChartData();
    const { OX, OY, W, H } = this.CHART;
    const step = data.length > 1 ? W / (data.length - 1) : 0;
    return data.map((pct, i) => {
      const x = OX + i * step;
      const y = OY + H - (pct / 100) * H;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');
  });

  protected readonly lineChartDots = computed(() => {
    const data = this.lineChartData();
    const { OX, OY, W, H } = this.CHART;
    const step = data.length > 1 ? W / (data.length - 1) : 0;
    return data.map((pct, i) => ({
      cx: OX + i * step,
      cy: OY + H - (pct / 100) * H,
      pct,
    }));
  });

  // ── Calendar ──────────────────────────────────────────────────────────────
  protected readonly sallesOptions = computed(() =>
    [...new Set((this.planningData() ?? []).map(s => s.salleNom))].sort(),
  );

  protected readonly visibleSalles = computed<SallePlanning[]>(() => {
    let salles = this.planningData() ?? [];
    const f = this.filterSalle();
    const q = this.searchQuery().toLowerCase().trim();
    if (f) salles = salles.filter(s => s.salleNom === f);
    if (q) salles = salles.filter(s =>
      s.salleNom.toLowerCase().includes(q) ||
      s.creneaux.some(c => c.inscritNom.toLowerCase().includes(q)),
    );
    return salles;
  });

  protected readonly gridTemplate = computed(() =>
    `140px repeat(${Math.max(this.visibleSalles().length, 1)}, minmax(170px, 1fr))`,
  );

  protected readonly loaded = computed(() => this.planningData() !== null);

  constructor() {
    this.load();
    this.refreshSub = interval(60_000).subscribe(() => this.load());
  }

  ngOnDestroy(): void { this.refreshSub?.unsubscribe(); }

  // ── Load ──────────────────────────────────────────────────────────────────
  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.planningService.planningDuJour(this.selectedDate).subscribe({
      next: d => { this.planningData.set(d); this.updateTs(); this.loading.set(false); },
      error: () => { this.error.set("Impossible de charger le planning."); this.loading.set(false); },
    });
    this.planningService.occupationActuelle().subscribe({
      next: d => this.occupationData.set(d),
      error: () => {},
    });
  }

  protected onDateChange(): void { this.planningData.set(null); this.load(); }

  // ── Cell helpers ──────────────────────────────────────────────────────────
  protected isSalleDisponible(salleId: number): boolean {
    const salle = this.planningData()?.find(s => s.salleId === salleId);
    if (!salle || salle.creneaux.length === 0) return true;
    // Fusionner uniquement si AUCUN créneau n'est actif ou à venir
    return salle.creneaux.every(
      c => this.calcStatut(c.heureDebut, c.heureFin) === 'LIBRE',
    );
  }

  protected getCellCreneau(salleId: number, slotStart: string): PlanningCreneau | null {
    const salle = this.planningData()?.find(s => s.salleId === salleId);
    if (!salle) return null;
    const c = salle.creneaux.find(c => c.heureDebut === slotStart);
    if (!c) return null;
    const ft = this.filterType();
    if (ft && c.typeReservation !== ft) return null;
    const fs = this.filterStatut();
    if (fs) {
      const st = this.calcStatut(c.heureDebut, c.heureFin);
      if (st !== fs) return null;
    }
    return c;
  }

  /** Case sans réservation : « Libre » tant que le créneau n'est pas passé, vide sinon (ou si un autre statut est filtré). */
  protected libreVisible(slot: { start: string; end: string }): boolean {
    const fs = this.filterStatut();
    if (fs && fs !== 'LIBRE') return false;
    if (this.filterType()) return false;
    const today = new Date().toISOString().slice(0, 10);
    if (this.selectedDate < today) return false;
    if (this.selectedDate > today) return true;
    return this.calcStatut(slot.start, slot.end) !== 'LIBRE';
  }

  protected getSlotStatut(c: PlanningCreneau): OccupStatut {
    return this.calcStatut(c.heureDebut, c.heureFin);
  }

  // ── Modal ─────────────────────────────────────────────────────────────────
  protected openModal(c: PlanningCreneau, salle: SallePlanning): void {
    this.modal.set({
      reservationId:   c.reservationId,
      salleNom:        salle.salleNom,
      date:            this.selectedDate,
      heureDebut:      c.heureDebut,
      heureFin:        c.heureFin,
      typeReservation: c.typeReservation,
      inscritNom:      c.inscritNom,
      inscritEmail:    c.inscritEmail,
      inscritProfil:   c.inscritProfil,
      nombreParticipants: c.nombreParticipants,
      statutPaiement:  c.statutPaiement,
      statut:          this.calcStatut(c.heureDebut, c.heureFin),
    });
  }

  protected closeModal(): void { this.modal.set(null); }

  // ── Private utils ─────────────────────────────────────────────────────────
  private calcStatut(heureDebut: string, heureFin: string): OccupStatut {
    const now = new Date();
    const hh  = now.getHours() * 60 + now.getMinutes();
    const [h1, m1] = heureDebut.split(':').map(Number);
    const [h2, m2] = heureFin.split(':').map(Number);
    if (hh >= h1 * 60 + m1 && hh < h2 * 60 + m2) return 'OCCUPEE';
    if (hh < h1 * 60 + m1) return 'RESERVATION_A_VENIR';
    return 'LIBRE';
  }

  private toMin(hhmm: string): number {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + (m ?? 0);
  }

  private donutDash(value: number, total: number, circ: number): string {
    if (total === 0) return `0 ${circ}`;
    const len = (value / total) * circ;
    return `${len} ${circ - len}`;
  }

  private updateTs(): void {
    this.lastRefresh.set(
      new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    );
  }
}
