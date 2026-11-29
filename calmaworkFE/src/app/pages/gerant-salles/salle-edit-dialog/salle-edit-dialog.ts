import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ApiError } from '../../../models/auth.models';
import { Observable } from 'rxjs';

import { equipementIcon } from '../../../models/equipement-icons';
import { Equipement, Salle, TYPE_SALLE_OPTIONS, TypeSalle, UpdateSalleRequest } from '../../../models/salle.models';
import { SalleService } from '../../../services/salle.service';
import { Alert } from '../../../shared/alert/alert';

export interface SalleEditDialogData {
  /** Absent : création d'une salle ; présent : modification. */
  salle?: Salle;
  /** Catalogue des équipements (déjà chargé par la page). */
  equipements: Equipement[];
}

type FieldName = 'nom' | 'capacite' | 'type';

/**
 * Panneau latéral d'ajout (US04) ou de modification (US05) d'une salle, pré-rempli en modification.
 * Il enregistre lui-même (POST / PUT) afin d'afficher les erreurs du serveur sans se fermer ;
 * il se ferme avec la salle enregistrée, ou undefined si annulé.
 */
@Component({
  selector: 'app-salle-edit-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    Alert,
  ],
  templateUrl: './salle-edit-dialog.html',
  styleUrl: './salle-edit-dialog.scss',
})
export class SalleEditDialog {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly salleService = inject(SalleService);
  private readonly dialogRef = inject<MatDialogRef<SalleEditDialog, Salle>>(MatDialogRef);
  protected readonly data = inject<SalleEditDialogData>(MAT_DIALOG_DATA);

  protected readonly types = TYPE_SALLE_OPTIONS;
  protected readonly isEdit = !!this.data.salle;
  protected readonly icon = equipementIcon;

  protected readonly form = this.fb.group({
    nom: [this.data.salle?.nom ?? '', [Validators.required, Validators.maxLength(100)]],
    capacite: this.fb.control<number | null>(this.data.salle?.capacite ?? null, [
      Validators.required,
      Validators.min(1),
      Validators.pattern(/^\d+$/),
    ]),
    type: this.fb.control<TypeSalle | ''>(this.data.salle?.type ?? '', Validators.required),
  });

  protected readonly nouvelEquipement = this.fb.control('', Validators.maxLength(100));
  protected readonly selectedIds = signal<number[]>(this.data.salle?.equipements.map((e) => e.id) ?? []);
  protected readonly nouveaux = signal<string[]>([]);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected isSelected(id: number): boolean {
    return this.selectedIds().includes(id);
  }

  protected toggleEquipement(id: number, checked: boolean): void {
    this.selectedIds.update((ids) => (checked ? (ids.includes(id) ? ids : [...ids, id]) : ids.filter((i) => i !== id)));
  }

  protected addNouvelEquipement(event?: Event): void {
    event?.preventDefault();
    const nom = this.nouvelEquipement.value.trim().replace(/\s+/g, ' ');
    if (!nom || this.nouvelEquipement.invalid) {
      return;
    }
    const cle = nom.toLowerCase();
    const existant = this.data.equipements.find((e) => e.nom.toLowerCase() === cle);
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
    this.addNouvelEquipement();

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const request: UpdateSalleRequest = {
      nom: value.nom.trim(),
      capacite: Number(value.capacite),
      type: value.type as TypeSalle,
      equipementIds: this.selectedIds(),
      nouveauxEquipements: this.nouveaux(),
    };

    this.submitting.set(true);
    const request$: Observable<Salle> = this.isEdit
      ? this.salleService.updateSalle(this.data.salle!.id, request)
      : this.salleService.createSalle(request);
    request$.subscribe({
      next: (salle) => {
        this.submitting.set(false);
        this.dialogRef.close(salle);
      },
      error: (error: HttpErrorResponse) => this.onError(error),
    });
  }

  protected hasError(name: FieldName, error: string): boolean {
    return this.form.controls[name].hasError(error);
  }

  protected serverError(name: FieldName): string | null {
    const value = this.form.controls[name].errors?.['server'];
    return typeof value === 'string' ? value : null;
  }

  private onError(error: HttpErrorResponse): void {
    this.submitting.set(false);
    const body = error.error as Partial<ApiError> | null;

    if (error.status === 0) {
      this.errorMessage.set('Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.');
    } else if (error.status === 404) {
      this.errorMessage.set('Cette salle n\'existe plus. Fermez la fenêtre et actualisez la liste.');
    } else if (error.status === 400 || error.status === 409) {
      const general: string[] = [];
      for (const fe of body?.fieldErrors ?? []) {
        const control = this.form.get(fe.field);
        if (control) {
          control.setErrors({ ...control.errors, server: fe.message });
          control.markAsTouched();
        } else {
          general.push(fe.message);
        }
      }
      if (general.length > 0) {
        this.errorMessage.set(general.join(' '));
      } else if (!body?.fieldErrors?.length) {
        this.errorMessage.set(body?.message ?? 'La demande est invalide.');
      }
    } else if (error.status !== 401 && error.status !== 403) {
      this.errorMessage.set('Une erreur est survenue. Veuillez réessayer plus tard.');
    }
  }
}
