import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleChange, MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableModule } from '@angular/material/table';

import { ApiError } from '../../models/auth.models';
import { CreateSalleRequest, Equipement, Salle, TYPE_SALLE_OPTIONS, TypeSalle } from '../../models/salle.models';
import { ConfirmDialogService } from '../../services/confirm-dialog.service';
import { NotificationService } from '../../services/notification.service';
import { SalleService } from '../../services/salle.service';
import { Alert } from '../../shared/alert/alert';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { LoadingState } from '../../shared/loading-state/loading-state';
import { SalleEditDialog, SalleEditDialogData } from './salle-edit-dialog/salle-edit-dialog';

type FieldName = 'nom' | 'capacite' | 'type';

/**
 * Page du gérant : ajout d'une salle (US04) et gestion du parc (US05) : modification dans une modale,
 * activation / désactivation immédiate, suppression confirmée (refusée par le serveur si des réservations existent).
 */
@Component({
  selector: 'app-gerant-salles',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatCheckboxModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    MatTableModule,
    Alert,
    EmptyState,
    LoadingState,
  ],
  templateUrl: './gerant-salles.html',
  styleUrl: './gerant-salles.scss',
})
export class GerantSalles {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly salleService = inject(SalleService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly dialog = inject(MatDialog);

  protected readonly types = TYPE_SALLE_OPTIONS;
  protected readonly columns = ['nom', 'capacite', 'type', 'equipements', 'statut', 'actions'];

  protected readonly form = this.fb.group({
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    capacite: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(1),
      Validators.pattern(/^\d+$/), // entier uniquement
    ]),
    type: this.fb.control<TypeSalle | ''>('', Validators.required),
  });

  /** Saisie d'un équipement absent du catalogue (créé à la volée à l'enregistrement de la salle). */
  protected readonly nouvelEquipement = this.fb.control('', Validators.maxLength(100));

  /** Permet de remettre le formulaire à l'état « non soumis » (sinon Material réaffiche les erreurs). */
  private readonly formDirective = viewChild(FormGroupDirective);

  /** null = chargement en cours. */
  protected readonly salles = signal<Salle[] | null>(null);
  protected readonly equipements = signal<Equipement[] | null>(null);
  protected readonly selectedIds = signal<number[]>([]);
  protected readonly nouveaux = signal<string[]>([]);
  protected readonly sallesError = signal<string | null>(null);
  protected readonly equipementsError = signal<string | null>(null);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  /** Salles dont une action (statut, suppression) est en cours : leurs boutons sont désactivés. */
  protected readonly busyIds = signal<number[]>([]);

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
    this.equipementsError.set(null);
    this.salleService.listEquipements().subscribe({
      next: (equipements) => this.equipements.set(equipements),
      error: () => {
        this.equipements.set([]);
        this.equipementsError.set('Impossible de charger les équipements.');
      },
    });
  }

  protected isSelected(id: number): boolean {
    return this.selectedIds().includes(id);
  }

  protected toggleEquipement(id: number, checked: boolean): void {
    this.selectedIds.update((ids) => (checked ? (ids.includes(id) ? ids : [...ids, id]) : ids.filter((i) => i !== id)));
  }

  /** Ajoute un équipement saisi : s'il existe déjà au catalogue (casse ignorée), on le coche au lieu de le dupliquer. */
  protected addNouvelEquipement(event?: Event): void {
    event?.preventDefault(); // Entrée ne doit pas soumettre le formulaire de la salle
    const nom = this.nouvelEquipement.value.trim().replace(/\s+/g, ' ');
    if (!nom || this.nouvelEquipement.invalid) {
      return;
    }
    const cle = nom.toLowerCase();

    const existant = (this.equipements() ?? []).find((e) => e.nom.toLowerCase() === cle);
    if (existant) {
      this.toggleEquipement(existant.id, true);
    } else if (!this.nouveaux().some((n) => n.toLowerCase() === cle)) {
      this.nouveaux.update((noms) => [...noms, nom]);
    }
    this.nouvelEquipement.reset('');
  }

  protected removeNouveau(nom: string): void {
    this.nouveaux.update((noms) => noms.filter((n) => n !== nom));
  }

  protected onSubmit(): void {
    this.errorMessage.set(null);
    this.addNouvelEquipement(); // un nom saisi mais pas encore ajouté est pris en compte

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const request: CreateSalleRequest = {
      nom: value.nom.trim(),
      capacite: Number(value.capacite),
      type: value.type as TypeSalle,
      equipementIds: this.selectedIds(),
      nouveauxEquipements: this.nouveaux(),
    };

    this.submitting.set(true);
    this.salleService.createSalle(request).subscribe({
      next: (salle) => {
        this.submitting.set(false);
        this.salles.update((list) => [salle, ...(list ?? [])]);
        this.formDirective()?.resetForm({ nom: '', capacite: null, type: '' });
        this.selectedIds.set([]);
        this.nouveaux.set([]);
        this.nouvelEquipement.reset('');
        this.notifications.success(`La salle « ${salle.nom} » a été ajoutée.`);
        this.loadEquipements(); // le catalogue peut contenir de nouveaux équipements
      },
      error: (error: HttpErrorResponse) => this.onCreateError(error),
    });
  }

  protected isBusy(id: number): boolean {
    return this.busyIds().includes(id);
  }

  // ------------------------------------------------------------------ US05 : modification

  protected openEdit(salle: Salle): void {
    this.dialog
      .open<SalleEditDialog, SalleEditDialogData, Salle>(SalleEditDialog, {
        data: { salle, equipements: this.equipements() ?? [] },
        width: 'min(96vw, 560px)',
        maxHeight: '92vh',
        autoFocus: '#edit-nom',
      })
      .afterClosed()
      .subscribe((updated) => {
        if (updated) {
          this.replaceSalle(updated);
          this.notifications.success(`La salle « ${updated.nom} » a été modifiée.`);
          this.loadEquipements(); // de nouveaux équipements ont pu être créés
        }
      });
  }

  // ------------------------------------------------------------------ US05 : activation / désactivation

  protected onToggleActif(salle: Salle, event: MatSlideToggleChange): void {
    const actif = event.checked;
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
        event.source.checked = salle.actif; // le switch revient à l'état réel
        this.notifications.error('La modification du statut a échoué. Réessayez.');
      },
    });
  }

  // ------------------------------------------------------------------ US05 : suppression

  protected confirmDelete(salle: Salle): void {
    this.confirmDialog
      .confirm({
        title: 'Supprimer cette salle ?',
        message: `La salle « ${salle.nom} » sera définitivement supprimée. Cette action est irréversible.`,
        confirmLabel: 'Supprimer',
        destructive: true,
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.deleteSalle(salle);
        }
      });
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
    const message = serverMessage
      ?? `Impossible de supprimer la salle « ${salle.nom} » : des réservations y sont liées.`;
    if (!salle.actif) {
      this.notifications.error(message);
      return;
    }
    this.confirmDialog
      .confirm({
        title: 'Suppression impossible',
        message,
        confirmLabel: 'Désactiver la salle',
        cancelLabel: 'Fermer',
      })
      .subscribe((deactivate) => {
        if (deactivate) {
          this.setBusy(salle.id, true);
          this.salleService.setActif(salle.id, false).subscribe({
            next: (updated) => {
              this.setBusy(salle.id, false);
              this.replaceSalle(updated);
              this.notifications.success(`La salle « ${updated.nom} » est désactivée.`);
            },
            error: () => {
              this.setBusy(salle.id, false);
              this.notifications.error('La désactivation a échoué. Réessayez.');
            },
          });
        }
      });
  }

  private replaceSalle(updated: Salle): void {
    this.salles.update((list) => (list ?? []).map((s) => (s.id === updated.id ? updated : s)));
  }

  private setBusy(id: number, busy: boolean): void {
    this.busyIds.update((ids) => (busy ? [...ids, id] : ids.filter((i) => i !== id)));
  }

  protected hasError(name: FieldName, error: string): boolean {
    return this.form.controls[name].hasError(error);
  }

  /** Message renvoyé par le serveur pour ce champ (400 / 409), le cas échéant. */
  protected serverError(name: FieldName): string | null {
    const value = this.form.controls[name].errors?.['server'];
    return typeof value === 'string' ? value : null;
  }

  private onCreateError(error: HttpErrorResponse): void {
    this.submitting.set(false);
    const body = error.error as Partial<ApiError> | null;

    if (error.status === 0) {
      this.errorMessage.set('Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.');
    } else if (error.status === 400 || error.status === 409) {
      const general: string[] = [];
      for (const fe of body?.fieldErrors ?? []) {
        const control = this.form.get(fe.field);
        if (control) {
          control.setErrors({ ...control.errors, server: fe.message });
          control.markAsTouched();
        } else {
          general.push(fe.message); // equipementIds, nouveauxEquipements[0]...
        }
      }
      if (general.length > 0) {
        this.errorMessage.set(general.join(' '));
      } else if (!body?.fieldErrors?.length) {
        this.errorMessage.set(body?.message ?? 'La demande est invalide.');
      }
    } else if (error.status !== 401 && error.status !== 403) {
      // 401 et 403 sont déjà gérés par l'intercepteur (redirections)
      this.errorMessage.set('Une erreur est survenue. Veuillez réessayer plus tard.');
    }
  }
}
