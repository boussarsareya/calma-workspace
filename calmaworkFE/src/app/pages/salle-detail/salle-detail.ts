import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { TYPE_SALLE_ICONS, equipementIcon } from '../../models/equipement-icons';
import { formatDuree } from '../../models/regle-reservation.models';
import { SalleDetail as SalleDetailModel } from '../../models/salle-consultation.models';
import { SalleConsultationService } from '../../services/salle-consultation.service';
import { Alert } from '../../shared/alert/alert';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { LoadingState } from '../../shared/loading-state/loading-state';
import { PageHero } from '../../shared/page-hero/page-hero';

/**
 * Fiche d'une salle (US07) : capacité, type, équipements et règles de réservation applicables à son type.
 * Design de l'espace gérant (bandeau, panneaux), toujours en palette claire.
 */
@Component({
  selector: 'app-salle-detail',
  imports: [MatIconModule, RouterLink, Alert, EmptyState, LoadingState, PageHero],
  templateUrl: './salle-detail.html',
  styleUrl: './salle-detail.scss',
  host: { class: 'theme-light cw-page' },
})
export class SalleDetail {
  private readonly consultation = inject(SalleConsultationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly formatDuree = formatDuree;
  // Icônes partagées avec l'espace gérant (gerant-salles)
  protected readonly typeIcons = TYPE_SALLE_ICONS;
  protected readonly icon = equipementIcon;

  /** null = chargement en cours. */
  protected readonly salle = signal<SalleDetailModel | null>(null);
  protected readonly notFound = signal(false);
  protected readonly error = signal<string | null>(null);
  private id: number | null = null;

  constructor() {
    inject(ActivatedRoute)
      .paramMap.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const id = Number(params.get('id'));
        this.id = Number.isInteger(id) && id > 0 ? id : null;
        this.load();
      });
  }

  protected load(): void {
    this.salle.set(null);
    this.error.set(null);
    this.notFound.set(false);
    if (this.id === null) {
      this.notFound.set(true);
      return;
    }
    this.consultation.getSalle(this.id).subscribe({
      next: (salle) => this.salle.set(salle),
      error: (err: HttpErrorResponse) => {
        if (err.status === 404) {
          this.notFound.set(true);
        } else {
          this.error.set('Impossible de charger la fiche de cette salle. Vérifiez votre connexion puis réessayez.');
        }
      },
    });
  }
}
