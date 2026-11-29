import { Component, computed, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

import { AGENT_ROLE_OPTIONS, Agent, AgentRole } from '../../models/agent.models';
import { ROLE_LABELS } from '../../models/auth.models';
import { AgentService } from '../../services/agent.service';
import { ConfirmDialogService } from '../../services/confirm-dialog.service';
import { NotificationService } from '../../services/notification.service';
import { Alert } from '../../shared/alert/alert';
import { PageHero } from '../../shared/page-hero/page-hero';
import { StatCard } from '../gerant-dashboard/stat-card/stat-card';
import { AgentFormDialog, AgentFormDialogData } from './agent-form-dialog/agent-form-dialog';

type StatutFiltre = 'TOUS' | 'ACTIF' | 'INACTIF';
type Tri = 'RECENT' | 'NOM_ASC' | 'NOM_DESC';

const PAGE_SIZE = 8;

/** Gestion des agents : statistiques, équipe (recherche, filtres, tri, pagination), création et modification en panneau latéral. */
@Component({
  selector: 'app-gerant-agents',
  imports: [MatIconModule, MatTooltipModule, Alert, PageHero, StatCard],
  templateUrl: './gerant-agents.html',
  styleUrl: './gerant-agents.scss',
})
export class GerantAgents {
  private readonly agentService = inject(AgentService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);
  private readonly dialog = inject(MatDialog);

  protected readonly roles = AGENT_ROLE_OPTIONS;

  /** null = chargement en cours. */
  protected readonly agents = signal<Agent[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly busyIds = signal<number[]>([]);

  // --- Filtres ---
  protected readonly query = signal('');
  protected readonly roleFilter = signal<AgentRole | 'TOUS'>('TOUS');
  protected readonly statutFilter = signal<StatutFiltre>('TOUS');
  protected readonly tri = signal<Tri>('RECENT');
  protected readonly page = signal(1);

  // --- Statistiques (données réelles) ---
  protected readonly stats = computed(() => {
    const list = this.agents() ?? [];
    const actifs = list.filter((a) => a.actif).length;
    return {
      total: list.length,
      actifs,
      inactifs: list.length - actifs,
      suivi: list.filter((a) => a.role === 'AGENT_SUIVI').length,
      paiement: list.filter((a) => a.role === 'AGENT_PAIEMENT').length,
    };
  });

  protected readonly filtered = computed(() => {
    const q = normalize(this.query());
    const role = this.roleFilter();
    const statut = this.statutFilter();
    const list = (this.agents() ?? []).filter(
      (a) =>
        (!q || normalize(`${a.prenom} ${a.nom} ${a.nom} ${a.prenom} ${a.email}`).includes(q)) &&
        (role === 'TOUS' || a.role === role) &&
        (statut === 'TOUS' || (statut === 'ACTIF') === a.actif),
    );
    const byName = (a: Agent, b: Agent) => `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, 'fr');
    switch (this.tri()) {
      case 'NOM_ASC':
        return [...list].sort(byName);
      case 'NOM_DESC':
        return [...list].sort((a, b) => byName(b, a));
      default:
        return [...list].sort((a, b) => b.dateCreation.localeCompare(a.dateCreation) || b.id - a.id);
    }
  });

  protected readonly pageCount = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));
  protected readonly paged = computed(() => {
    const p = Math.min(this.page(), this.pageCount());
    return this.filtered().slice((p - 1) * PAGE_SIZE, p * PAGE_SIZE);
  });
  protected readonly rangeLabel = computed(() => {
    const total = this.filtered().length;
    if (total === 0) return '';
    const p = Math.min(this.page(), this.pageCount());
    return `Affichage de ${(p - 1) * PAGE_SIZE + 1} à ${Math.min(p * PAGE_SIZE, total)} sur ${total} agent${total > 1 ? 's' : ''}`;
  });
  protected readonly pages = computed(() => Array.from({ length: this.pageCount() }, (_, i) => i + 1));
  protected readonly hasFilters = computed(
    () => !!this.query() || this.roleFilter() !== 'TOUS' || this.statutFilter() !== 'TOUS',
  );

  constructor() {
    this.loadAgents();
  }

  protected loadAgents(): void {
    this.loadError.set(null);
    this.agents.set(null);
    this.agentService.list().subscribe({
      next: (agents) => this.agents.set(agents),
      error: () => {
        this.agents.set([]);
        this.loadError.set('Impossible de charger la liste des agents.');
      },
    });
  }

  // --- Filtres ---
  protected setQuery(v: string): void {
    this.query.set(v);
    this.page.set(1);
  }

  protected setRole(v: string): void {
    this.roleFilter.set(v as AgentRole | 'TOUS');
    this.page.set(1);
  }

  protected setStatut(v: string): void {
    this.statutFilter.set(v as StatutFiltre);
    this.page.set(1);
  }

  protected setTri(v: string): void {
    this.tri.set(v as Tri);
  }

  protected resetFilters(): void {
    this.query.set('');
    this.roleFilter.set('TOUS');
    this.statutFilter.set('TOUS');
    this.page.set(1);
  }

  protected goTo(p: number): void {
    this.page.set(Math.min(Math.max(1, p), this.pageCount()));
  }

  // --- Création / modification ---
  protected openForm(agent?: Agent): void {
    this.dialog
      .open<AgentFormDialog, AgentFormDialogData, Agent>(AgentFormDialog, {
        data: { agent },
        panelClass: 'calma-drawer',
        position: { right: '0', top: '0' },
        height: '100dvh',
        width: 'min(100vw, 480px)',
        maxWidth: '100vw',
        autoFocus: '#nom',
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.notifications.success(
            agent ? `Les informations de ${saved.prenom} ${saved.nom} ont été mises à jour.` : `Le compte de ${saved.prenom} ${saved.nom} a été créé.`,
          );
          this.loadAgents(); // liste actualisée depuis le serveur
        }
      });
  }

  // --- Activation / désactivation ---
  protected toggle(agent: Agent): void {
    if (agent.actif) {
      this.confirmDialog
        .confirm({
          title: 'Désactiver ce compte ?',
          message: `${agent.prenom} ${agent.nom} ne pourra plus se connecter tant que son compte est désactivé.`,
          confirmLabel: 'Désactiver',
          destructive: true,
        })
        .subscribe((confirmed) => {
          if (confirmed) {
            this.updateStatus(agent, false);
          }
        });
    } else {
      this.updateStatus(agent, true);
    }
  }

  protected roleLabel(role: AgentRole): string {
    return ROLE_LABELS[role];
  }

  protected initials(agent: Agent): string {
    return `${agent.prenom.charAt(0)}${agent.nom.charAt(0)}`.toUpperCase();
  }

  protected formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  protected isBusy(id: number): boolean {
    return this.busyIds().includes(id);
  }

  private updateStatus(agent: Agent, actif: boolean): void {
    this.busyIds.update((ids) => [...ids, agent.id]);
    this.agentService.setActif(agent.id, actif).subscribe({
      next: (updated) => {
        this.busyIds.update((ids) => ids.filter((i) => i !== agent.id));
        this.agents.update((list) => (list ?? []).map((a) => (a.id === updated.id ? updated : a)));
        this.notifications.success(
          actif ? `Le compte de ${agent.prenom} ${agent.nom} est réactivé.` : `Le compte de ${agent.prenom} ${agent.nom} est désactivé.`,
        );
      },
      error: () => {
        this.busyIds.update((ids) => ids.filter((i) => i !== agent.id));
        this.notifications.error('La modification du compte a échoué. Réessayez.');
      },
    });
  }
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
