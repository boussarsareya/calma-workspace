import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

type NotificationType = 'success' | 'error' | 'warning' | 'info';

/** Notifications éphémères (snackbar). Les erreurs restent plus longtemps et sont annoncées en priorité. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);

  success(message: string): void {
    this.show('success', message, 5000);
  }

  error(message: string): void {
    this.show('error', message, 9000);
  }

  warning(message: string): void {
    this.show('warning', message, 7000);
  }

  info(message: string): void {
    this.show('info', message, 5000);
  }

  private show(type: NotificationType, message: string, duration: number): void {
    this.snackBar.open(message, 'Fermer', {
      duration,
      panelClass: ['snack', `snack--${type}`],
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });
  }
}
