import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, computed, effect, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Carte statistique : icône, valeur (animée), libellé, détail et mini-courbe facultative. */
@Component({
  selector: 'app-stat-card',
  imports: [MatIconModule],
  templateUrl: './stat-card.html',
  styleUrl: './stat-card.scss',
  host: { '[class]': "'tone-' + tone()" },
})
export class StatCard {
  readonly icon = input.required<string>();
  readonly label = input.required<string>();
  /** null : donnée pas encore disponible dans l'application (affiche « — »). */
  readonly value = input<number | null>(null);
  readonly detail = input('');
  /** Tendance affichée à droite (ex. « +2 »), et son sens. */
  readonly trend = input<string | null>(null);
  readonly trendDirection = input<'up' | 'down' | 'flat'>('flat');
  readonly tone = input<'navy' | 'orange'>('navy');
  /** Valeurs de la mini-courbe (au moins 2). */
  readonly spark = input<number[]>([]);

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly shown = signal<number | null>(null);

  protected readonly sparkPath = computed(() => {
    const v = this.spark();
    if (v.length < 2) {
      return null;
    }
    const max = Math.max(...v, 1);
    const pts = v.map((y, i) => `${(i / (v.length - 1)) * 100},${28 - (y / max) * 24}`);
    return { line: `M${pts.join(' L')}`, area: `M0,30 L${pts.join(' L')} L100,30 Z` };
  });

  constructor() {
    // Compteur animé de 0 à la valeur (désactivé si l'utilisateur préfère moins d'animations)
    effect((onCleanup) => {
      const target = this.value();
      const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (target === null || !this.isBrowser || reduced || typeof requestAnimationFrame !== 'function') {
        this.shown.set(target);
        return;
      }
      const start = performance.now();
      let frame = requestAnimationFrame(function step(this: StatCard, now: number) {
        const t = Math.min(1, (now - start) / 700);
        this.shown.set(Math.round(target * (1 - Math.pow(1 - t, 3))));
        if (t < 1) {
          frame = requestAnimationFrame(step.bind(this));
        }
      }.bind(this));
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }
}
