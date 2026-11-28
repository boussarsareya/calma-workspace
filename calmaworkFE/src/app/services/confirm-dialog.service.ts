import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, map } from 'rxjs';

import { ConfirmDialog, ConfirmDialogData } from '../shared/confirm-dialog/confirm-dialog';

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  private readonly dialog = inject(MatDialog);

  /**
   * Ouvre la boîte de confirmation ; émet true si l'utilisateur confirme, false sinon (Annuler, Échap, clic extérieur).
   *
   * Exemple (suppression d'une salle) :
   *   this.confirm.confirm({ title: 'Supprimer la salle ?', message: '…', confirmLabel: 'Supprimer', destructive: true })
   *     .subscribe(ok => { if (ok) { … } });
   */
  confirm(data: ConfirmDialogData): Observable<boolean> {
    return this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        data,
        width: 'min(92vw, 440px)',
        autoFocus: '[cdkFocusInitial]',
      })
      .afterClosed()
      .pipe(map((result) => result === true));
  }
}
