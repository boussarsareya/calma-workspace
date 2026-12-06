import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, signal, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { interval, Subscription } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { PlanningService } from '../../services/planning.service';
import {
  OCCUPATION_LABELS,
  PROFIL_LABELS,
  SalleOccupation,
  SallePlanning,
  PlanningCreneau,
} from '../../models/planning.models';
import { Salle, SallePhoto } from '../../models/salle.models';
import { sallePhotoUrl as resolveSallePhotoUrl } from '../../models/salle-photo-url';
import { Alert } from '../../shared/alert/alert';
import { SuiviRapportService } from '../../services/suivi-rapport.service';
import { PublicCatalogueService } from '../../services/public-catalogue.service';

interface CreneauFlat extends PlanningCreneau { salleNom: string; }

interface Activite {
  icon: string;
  color: 'green' | 'navy' | 'orange';
  titre: string;
  detail: string;
  heure: string;
}

@Component({
  selector: 'app-suivi-dashboard',
  imports: [RouterLink, MatIconModule, Alert, NgOptimizedImage],
  templateUrl: './suivi-dashboard.html',
  styleUrl: './suivi-dashboard.scss',
})
export class SuiviDashboard implements OnDestroy {
  private readonly planningService = inject(PlanningService);
  private readonly rapportService = inject(SuiviRapportService);
  /** Alertes du jour (null tant que non chargées) : alimente la carte « Alerte aujourd'hui ». */
  protected readonly nbAlertes = signal<number | null>(null);
  private readonly auth = inject(AuthService);
  private readonly publicCatalogue = inject(PublicCatalogueService);

  protected readonly prenom = computed(() => {
    const u = this.auth.currentUser();
    return u?.prenom || u?.nom || 'Agent';
  });
  protected readonly today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
  protected readonly todayIso = new Date().toISOString().slice(0, 10);

  protected readonly planningData = signal<SallePlanning[] | null>(null);
  protected readonly planningError = signal<string | null>(null);
  protected readonly filterSalle = signal('');
  protected readonly PROFIL_LABELS = PROFIL_LABELS;

  protected readonly occupationData = signal<SalleOccupation[] | null>(null);
  protected readonly occupationError = signal<string | null>(null);
  protected readonly catalogueSalles = signal<Salle[] | null>(null);
  protected readonly catalogueError = signal<string | null>(null);
  protected readonly lastRefresh = signal<string | null>(null);
  protected readonly OCCUPATION_LABELS = OCCUPATION_LABELS;

  private refreshSub?: Subscription;

  // ---- Computed stats (occupation) ----
  protected readonly totalSalles    = computed(() => this.occupationData()?.length ?? 0);
  protected readonly sallesOccupees = computed(() => this.occupationData()?.filter((s) => s.statut === 'OCCUPEE').length ?? 0);
  protected readonly sallesLibres   = computed(() => this.occupationData()?.filter((s) => s.statut === 'LIBRE').length ?? 0);
  protected readonly aVenir         = computed(() => this.occupationData()?.filter((s) => s.statut === 'RESERVATION_A_VENIR').length ?? 0);
  protected readonly tauxOccupation = computed(() =>
    this.totalSalles() > 0 ? Math.round((this.sallesOccupees() / this.totalSalles()) * 100) : 0,
  );
  protected readonly loaded = computed(() => this.occupationData() !== null);

  // ---- Donut chart computed values ----
  private readonly circ = 282.7;
  protected readonly donutLibreDash    = computed(() => this.donutDash(this.sallesLibres(),   this.totalSalles(), this.circ));
  protected readonly donutAVenirDash   = computed(() => this.donutDash(this.aVenir(),         this.totalSalles(), this.circ));
  protected readonly donutOccupeesDash = computed(() => this.donutDash(this.sallesOccupees(), this.totalSalles(), this.circ));
  protected readonly donutAVenirOffset = computed(() =>
    -(this.sallesLibres() / Math.max(this.totalSalles(), 1)) * this.circ,
  );
  protected readonly donutOccupeesOffset = computed(() =>
    -((this.sallesLibres() + this.aVenir()) / Math.max(this.totalSalles(), 1)) * this.circ,
  );

  // ---- Planning ----
  protected readonly creneauxDuJour = computed<CreneauFlat[]>(() =>
    (this.planningData() ?? [])
      .flatMap((s) => s.creneaux.map((c) => ({ ...c, salleNom: s.salleNom })))
      .sort((a, b) => a.heureDebut.localeCompare(b.heureDebut)),
  );
  protected readonly creneauxFiltres = computed(() => {
    const f = this.filterSalle().toLowerCase();
    return f ? this.creneauxDuJour().filter((c) => c.salleNom.toLowerCase().includes(f)) : this.creneauxDuJour();
  });
  protected readonly sallesOptions = computed(() =>
    [...new Set((this.planningData() ?? []).map((s) => s.salleNom))].sort(),
  );

  // ---- Activités récentes (derived from planning) ----
  protected readonly activites = computed<Activite[]>(() => {
    const creneaux = this.creneauxDuJour();
    const result: Activite[] = [];
    for (const c of creneaux.slice(0, 5)) {
      const isNow  = this.isNow(c.heureDebut, c.heureFin);
      const isPast = this.isPast(c.heureFin);
      if (isPast) {
        result.push({ icon: 'check_circle', color: 'green',
          titre: 'Salle libérée',
          detail: `${c.salleNom} · Fin de réservation`,
          heure: c.heureFin });
      } else if (isNow) {
        result.push({ icon: 'schedule', color: 'orange',
          titre: 'Réservation en cours',
          detail: `${c.salleNom} jusqu'à ${c.heureFin}`,
          heure: c.heureDebut });
      } else {
        result.push({ icon: 'event_available', color: 'navy',
          titre: 'Réservation confirmée',
          detail: `${c.salleNom} · ${c.heureDebut}–${c.heureFin} (${this.duree(c.heureDebut, c.heureFin)})`,
          heure: c.heureDebut });
      }
    }
    return result;
  });

  protected sallePhotoUrl(salleId: number): string | null {
    const salle = this.catalogueSalles()?.find((item) => item.id === salleId);
    const photos = salle?.photos ?? [];
    const photo: SallePhoto | undefined = photos.find((item) => item.principale) ?? photos[0];
    return photo ? resolveSallePhotoUrl(photo.url) : null;
  }

  constructor() {
    this.publicCatalogue.listSalles().subscribe({
      next: (salles) => this.catalogueSalles.set(salles),
      error: () => this.catalogueError.set('Impossible de charger les photos des salles.'),
    });
    this.chargerPlanning();
    this.chargerOccupation();
    this.chargerAlertes();
    this.refreshSub = interval(60_000).subscribe(() => { this.chargerOccupation(); this.chargerAlertes(); });
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe();
  }

  protected chargerPlanning(): void {
    this.planningService.planningDuJour(this.todayIso).subscribe({
      next: (data) => this.planningData.set(data),
      error: () => this.planningError.set('Impossible de charger le planning.'),
    });
  }

  protected chargerAlertes(): void {
    this.rapportService.alertes().subscribe({
      next: (a) => this.nbAlertes.set(a.filter((x) => x.severite !== 'INFO').length),
      error: () => this.nbAlertes.set(null),
    });
  }

  protected chargerOccupation(): void {
    this.planningService.occupationActuelle().subscribe({
      next: (data) => {
        this.occupationData.set(data);
        this.lastRefresh.set(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
      },
      error: () => this.occupationError.set('Impossible de charger l\'occupation.'),
    });
  }

  protected isNow(heureDebut: string, heureFin: string): boolean {
    const now = new Date();
    const hh = now.getHours() * 60 + now.getMinutes();
    const [h1, m1] = heureDebut.split(':').map(Number);
    const [h2, m2] = heureFin.split(':').map(Number);
    return hh >= h1 * 60 + m1 && hh < h2 * 60 + m2;
  }

  protected isPast(heureFin: string): boolean {
    const now = new Date();
    const hh = now.getHours() * 60 + now.getMinutes();
    const [h, m] = heureFin.split(':').map(Number);
    return hh >= h * 60 + m;
  }

  protected salleTypeIcon(type: string): string {
    switch (type) {
      case 'BUREAU_INDIVIDUEL': return 'person';
      case 'SALLE_REUNION': return 'groups';
      case 'OPEN_SPACE': return 'hub';
      case 'COWORKING': return 'laptop';
      case 'AMPHI': return 'school';
      default: return 'meeting_room';
    }
  }

  private duree(debut: string, fin: string): string {
    const [h1, m1] = debut.split(':').map(Number);
    const [h2, m2] = fin.split(':').map(Number);
    const diff = (h2 * 60 + m2) - (h1 * 60 + m1);
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    return h > 0 ? (m > 0 ? `${h}h${m.toString().padStart(2,'0')}` : `${h}h`) : `${m}min`;
  }

  /** Stroke-dasharray for donut chart segment */
  protected donutDash(value: number, total: number, circumference: number): string {
    if (total === 0) return '0 ' + circumference;
    const len = (value / total) * circumference;
    return `${len} ${circumference - len}`;
  }
}
