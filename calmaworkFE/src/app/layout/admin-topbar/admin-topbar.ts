import { Component, computed, inject, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ROLE_LABELS } from '../../models/auth.models';
import { ACTIVITE_ICONS, Activite, depuis } from '../../models/dashboard.models';
import { AgentService } from '../../services/agent.service';
import { AuthService } from '../../services/auth.service';
import { DashboardService } from '../../services/dashboard.service';
import { SalleService } from '../../services/salle.service';

interface SearchResult {
  kind: 'Salle' | 'Agent';
  label: string;
  detail: string;
  route: string;
}

/** Barre supérieure de l'espace gérant : recherche (salles, agents), notifications, profil. */
@Component({
  selector: 'app-admin-topbar',
  imports: [MatIconModule, MatMenuModule, RouterLink],
  templateUrl: './admin-topbar.html',
  styleUrl: './admin-topbar.scss',
  host: { '(document:keydown.escape)': 'closePanels()' },
})
export class AdminTopbar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly salleService = inject(SalleService);
  private readonly agentService = inject(AgentService);
  private readonly dashboardService = inject(DashboardService);

  readonly openMenu = output<void>();
  readonly logout = output<void>();

  protected readonly user = this.auth.currentUser;
  protected readonly roleLabel = computed(() => {
    const role = this.user()?.role;
    return role ? ROLE_LABELS[role] : '';
  });
  protected readonly initial = computed(() => (this.user()?.nom ?? '?').trim().charAt(0).toUpperCase());

  // --- Recherche : index chargé à la première saisie ---
  protected readonly query = signal('');
  protected readonly searchOpen = signal(false);
  private readonly index = signal<SearchResult[] | null>(null);
  protected readonly results = computed(() => {
    const q = normalize(this.query());
    const index = this.index();
    if (!q || !index) {
      return [];
    }
    return index.filter((r) => normalize(`${r.label} ${r.detail}`).includes(q)).slice(0, 6);
  });
  protected readonly indexLoading = computed(() => this.index() === null && this.query().trim() !== '');

  // --- Notifications : activités récentes réelles ---
  protected readonly notifOpen = signal(false);
  protected readonly activites = signal<Activite[]>([]);
  protected readonly hasRecent = computed(() =>
    this.activites().some((a) => Date.now() - new Date(a.date).getTime() < 24 * 3600 * 1000),
  );
  protected readonly icons = ACTIVITE_ICONS;
  protected readonly depuis = depuis;

  constructor() {
    this.dashboardService.get('7J').subscribe({
      next: (d) => this.activites.set(d.activites),
      error: () => this.activites.set([]),
    });
  }

  protected onSearchInput(value: string): void {
    this.query.set(value);
    this.searchOpen.set(true);
    if (this.index() === null && value.trim()) {
      this.loadIndex();
    }
  }

  protected submitSearch(event: Event): void {
    event.preventDefault();
    const first = this.results()[0];
    if (first) {
      this.go(first.route);
    }
  }

  protected go(route: string): void {
    this.closePanels();
    this.query.set('');
    void this.router.navigateByUrl(route);
  }

  protected toggleNotifications(): void {
    this.notifOpen.update((open) => !open);
    this.searchOpen.set(false);
  }

  protected closePanels(): void {
    this.searchOpen.set(false);
    this.notifOpen.set(false);
  }

  /** Fermeture différée : laisse le temps au clic sur un résultat d'être pris en compte. */
  protected onSearchBlur(): void {
    setTimeout(() => this.searchOpen.set(false), 150);
  }

  private loadIndex(): void {
    this.index.set(null);
    forkJoin({ salles: this.salleService.listSalles(), agents: this.agentService.list() }).subscribe({
      next: ({ salles, agents }) =>
        this.index.set([
          ...salles.map((s) => ({
            kind: 'Salle' as const,
            label: s.nom,
            detail: `${s.typeLibelle} · ${s.capacite} pers.${s.actif ? '' : ' · désactivée'}`,
            route: '/gerant/salles',
          })),
          ...agents.map((a) => ({
            kind: 'Agent' as const,
            label: `${a.prenom} ${a.nom}`,
            detail: `${ROLE_LABELS[a.role]} · ${a.email}`,
            route: '/gerant/agents',
          })),
        ]),
      error: () => this.index.set([]),
    });
  }
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
