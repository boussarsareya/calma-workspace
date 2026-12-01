import { Component, booleanAttribute, input } from '@angular/core';

/**
 * Logo Calma WorkSpace : lotus stylisé (pétales orange autour d'un cœur navy) + logotype.
 * `variant="light"` pour un fond navy (pied de page, bandeaux). Décoratif : le lien parent porte le nom accessible.
 */
@Component({
  selector: 'app-logo',
  templateUrl: './logo.html',
  styleUrl: './logo.scss',
  host: { '[class.logo--light]': "variant() === 'light'", '[class.logo--compact]': 'compact()', '[class.logo--mark]': 'markOnly()' },
})
export class Logo {
  readonly variant = input<'default' | 'light'>('default');
  /** Masque le sous-titre « WorkSpace » (petits écrans). */
  readonly compact = input(false, { transform: booleanAttribute });
  /** N'affiche que l'emblème (lotus), sans le logotype : pastilles, avatars. */
  readonly markOnly = input(false, { transform: booleanAttribute });
}
