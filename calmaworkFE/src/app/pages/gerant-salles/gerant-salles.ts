import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

import { ApiError } from '../../models/auth.models';
import { TYPE_SALLE_ICONS, equipementIcon } from '../../models/equipement-icons';
import { Equipement, Salle, TYPE_SALLE_OPTIONS, TypeSalle } from '../../models/salle.models';
import { ConfirmDialogService } from '../../services/confirm-dialog.service';
import { NotificationService } from '../../services/notification.service';
import { SalleService } from '../../services/salle.service';
import { Alert } from '../../shared/alert/alert';
import { PageHero } from '../../shared/page-hero/page-hero';
import { RoomPhotoGallery } from '../../shared/room-photo-gallery/room-photo-gallery';
import { StatCard } from '../gerant-dashboard/stat-card/stat-card';
import { SalleEditDialog, SalleEditDialogData } from './salle-edit-dialog/salle-edit-dialog';

type StatutFiltre = 'TOUS' | 'ACTIVES' | 'INACTIVES';
type Tri = 'NOM_ASC' | 'NOM_DESC' | 'CAP_DESC' | 'CAP_ASC';
type Vue = 'grid' | 'table';

const VUE_KEY = 'calma.salles.vue';

/**
 * Gestion des salles : statistiques, filtres, galerie ou tableau, ajout / modification en panneau latéral (US04, US05),
 * activation / désactivation et suppression contrôlée (refusée par le serveur si des réservations existent).
 */
@Component({
  selector: 'app-gerant-salles',
  imports: [MatIconModule, MatTooltipModule, Alert, PageHero, StatCard, RoomPhotoGallery],
  templateUrl: './gerant-salles.html',
  styleUrl: './gerant-salles.scss',
})
export class GerantSalles {
  private readonly salleService = inject(SalleService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly dialog = inject(MatDialog);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly types = TYPE_SALLE_OPTIONS;
  protected readonly typeIcons = TYPE_SALLE_ICONS;
  protected readonly icon = equipementIcon;
  protected readonly capacites = [0, 4, 8, 20, 50];

  /** null = chargement en cours. */
  protected readonly salles = signal<Salle[] | null>(null);
  protected readonly equipements = signal<Equipement[]>([]);
  protected readonly sallesError = signal<string | null>(null);
  protected readonly busyIds = signal<number[]>([]);

  // --- Filtres, tri, vue ---
  protected readonly query = signal('');
  protected readonly statut = signal<StatutFiltre>('TOUS');
  protected readonly typesFiltre = signal<TypeSalle[]>([]);
  protected readonly capaciteMin = signal(0);
  protected readonly equipFiltre = signal<number[]>([]);
  protected readonly tri = signal<Tri>('NOM_ASC');
  protected readonly vue = signal<Vue>(this.isBrowser && localStorage.getItem(VUE_KEY) === 'table' ? 'table' : 'grid');
  protected readonly filtersOpen = signal(false);

  protected readonly stats = computed(() => {
    const list = this.salles() ?? [];
    const actives = list.filter((s) => s.actif);
    return {
      total: list.length,
      actives: actives.length,
      inactives: list.length - actives.length,
      capacite: actives.reduce((sum, s) => sum + s.capacite, 0),
    };
  });

  protected readonly filtered = computed(() => {
    const q = normalize(this.query());
    const types = this.typesFiltre();
    const equip = this.equipFiltre();
    const list = (this.salles() ?? []).filter(
      (s) =>
        (!q || normalize(`${s.nom} ${s.typeLibelle} ${s.equipements.map((e) => e.nom).join(' ')}`).includes(q)) &&
        (this.statut() === 'TOUS' || (this.statut() === 'ACTIVES') === s.actif) &&
        (types.length === 0 || types.includes(s.type)) &&
        s.capacite >= this.capaciteMin() &&
        equip.every((id) => s.equipements.some((e) => e.id === id)),
    );
    const byName = (a: Salle, b: Salle) => a.nom.localeCompare(b.nom, 'fr');
    switch (this.tri()) {
      case 'NOM_DESC':
        return [...list].sort((a, b) => byName(b, a));
      case 'CAP_DESC':
        return [...list].sort((a, b) => b.capacite - a.capacite || byName(a, b));
      case 'CAP_ASC':
        return [...list].sort((a, b) => a.capacite - b.capacite || byName(a, b));
      default:
        return [...list].sort(byName);
    }
  });

  protected readonly activeFilterCount = computed(
    () =>
      (this.statut() !== 'TOUS' ? 1 : 0) + this.typesFiltre().length + (this.capaciteMin() > 0 ? 1 : 0) + this.equipFiltre().length,
  );

  constructor() {
    this.loadSalles();
    this.loadEquipements();
  }

  protected loadSalles(): void {
    this.sallesError.set(null);
    this.salles.set(null);
    this.salleService.listSalles().subscribe({
      next: (salles) => this.salles.set(salles),
      error: () => {
        this.salles.set([]);
        this.sallesError.set('Impossible de charger la liste des salles.');
      },
    });
  }

  protected loadEquipements(): void {
    this.salleService.listEquipements().subscribe({
      next: (e) => this.equipements.set(e),
      error: () => this.equipements.set([]),
    });
  }

  // --- Filtres ---
  protected toggleType(type: TypeSalle): void {
    this.typesFiltre.update((t) => (t.includes(type) ? t.filter((x) => x !== type) : [...t, type]));
  }

  protected toggleEquip(id: number): void {
    this.equipFiltre.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  protected resetFilters(): void {
    this.query.set('');
    this.statut.set('TOUS');
    this.typesFiltre.set([]);
    this.capaciteMin.set(0);
    this.equipFiltre.set([]);
  }

  protected setVue(vue: Vue): void {
    this.vue.set(vue);
    if (this.isBrowser) {
      localStorage.setItem(VUE_KEY, vue);
    }
  }

  protected setTri(v: string): void {
    this.tri.set(v as Tri);
  }

  protected setCapacite(v: string): void {
    this.capaciteMin.set(Number(v));
  }

  protected setStatut(v: StatutFiltre): void {
    this.statut.set(v);
  }

  protected isBusy(id: number): boolean {
    return this.busyIds().includes(id);
  }

  // --- Ajout / modification ---
  protected openForm(salle?: Salle): void {
    this.dialog
      .open<SalleEditDialog, SalleEditDialogData, Salle>(SalleEditDialog, {
        data: { salle, equipements: this.equipements() },
        panelClass: 'calma-drawer',
        position: { right: '0', top: '0' },
        height: '100dvh',
        width: 'min(100vw, 520px)',
        maxWidth: '100vw',
        autoFocus: '#edit-nom',
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.notifications.success(salle ? `La salle « ${saved.nom} » a été modifiée.` : `La salle « ${saved.nom} » a été ajoutée.`);
          this.loadSalles(); // liste actualisée depuis le serveur
          this.loadEquipements(); // de nouveaux équipements ont pu être créés
        }
      });
  }

  // --- Activation / désactivation (confirmation avant désactivation) ---
  protected toggleActif(salle: Salle): void {
    if (salle.actif) {
      this.confirmDialog
        .confirm({
          title: 'Désactiver cette salle ?',
          message: `La salle « ${salle.nom} » restera en base mais ne sera plus proposée à la réservation.`,
          confirmLabel: 'Désactiver',
          destructive: true,
        })
        .subscribe((ok) => ok && this.setActif(salle, false));
    } else {
      this.setActif(salle, true);
    }
  }

  private setActif(salle: Salle, actif: boolean): void {
    this.setBusy(salle.id, true);
    this.salleService.setActif(salle.id, actif).subscribe({
      next: (updated) => {
        this.setBusy(salle.id, false);
        this.replaceSalle(updated);
        this.notifications.success(
          actif
            ? `La salle « ${updated.nom} » est de nouveau proposée à la réservation.`
            : `La salle « ${updated.nom} » est désactivée : elle n'est plus proposée à la réservation.`,
        );
      },
      error: () => {
        this.setBusy(salle.id, false);
        this.notifications.error('La modification du statut a échoué. Réessayez.');
      },
    });
  }

  // --- Suppression contrôlée ---
  protected confirmDelete(salle: Salle): void {
    this.confirmDialog
      .confirm({
        title: 'Supprimer cette salle ?',
        message: `La salle « ${salle.nom} » sera définitivement supprimée. Cette action est irréversible.`,
        confirmLabel: 'Supprimer',
        destructive: true,
      })
      .subscribe((confirmed) => confirmed && this.deleteSalle(salle));
  }

  private deleteSalle(salle: Salle): void {
    this.setBusy(salle.id, true);
    this.salleService.deleteSalle(salle.id).subscribe({
      next: () => {
        this.setBusy(salle.id, false);
        this.salles.update((list) => (list ?? []).filter((s) => s.id !== salle.id));
        this.notifications.success(`La salle « ${salle.nom} » a été supprimée.`);
      },
      error: (error: HttpErrorResponse) => {
        this.setBusy(salle.id, false);
        if (error.status === 409) {
          this.onDeleteConflict(salle, (error.error as Partial<ApiError> | null)?.message);
        } else if (error.status === 404) {
          this.salles.update((list) => (list ?? []).filter((s) => s.id !== salle.id));
          this.notifications.error(`La salle « ${salle.nom} » n'existe plus.`);
        } else if (error.status !== 401 && error.status !== 403) {
          this.notifications.error('La suppression a échoué. Réessayez.');
        }
      },
    });
  }

  /** Suppression refusée (réservations liées) : on explique et on propose la désactivation si la salle est active. */
  private onDeleteConflict(salle: Salle, serverMessage?: string): void {
    const message = serverMessage ?? `Impossible de supprimer la salle « ${salle.nom} » : des réservations y sont liées.`;
    if (!salle.actif) {
      this.notifications.error(message);
      return;
    }
    this.confirmDialog
      .confirm({ title: 'Suppression impossible', message, confirmLabel: 'Désactiver la salle', cancelLabel: 'Fermer' })
      .subscribe((deactivate) => deactivate && this.setActif(salle, false));
  }

  private replaceSalle(updated: Salle): void {
    this.salles.update((list) => (list ?? []).map((s) => (s.id === updated.id ? updated : s)));
  }

  private setBusy(id: number, busy: boolean): void {
    this.busyIds.update((ids) => (busy ? [...ids, id] : ids.filter((i) => i !== id)));
  }
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
