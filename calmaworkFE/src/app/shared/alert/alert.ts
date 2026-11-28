import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

const ICONS: Record<AlertType, string> = {
  success: 'check_circle',
  error: 'error',
  warning: 'warning',
  info: 'info',
};

/** Message en ligne (succès, erreur, avertissement, information) : icône + texte, jamais la couleur seule. */
@Component({
  selector: 'app-alert',
  imports: [MatIconModule],
  templateUrl: './alert.html',
  styleUrl: './alert.scss',
})
export class Alert {
  readonly type = input<AlertType>('info');
  /** Valeur de data-testid posée sur le texte du message (tests). */
  readonly testId = input<string | null>(null);

  protected readonly icon = computed(() => ICONS[this.type()]);
  /** Les erreurs sont annoncées immédiatement, les autres poliment. */
  protected readonly role = computed(() => (this.type() === 'error' ? 'alert' : 'status'));
}
