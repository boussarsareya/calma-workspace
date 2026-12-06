import { Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { PAS_SELECTION, SalleDisponibilite, Segment, Selection, hhmm, segments } from '../../../models/room-finder.models';
import { sallePhotoUrl } from '../../../models/salle-photo-url';

type Mode = 'nouveau' | 'debut' | 'fin' | 'deplacer';

interface Ligne {
  dispo: SalleDisponibilite;
  segments: Segment[];
  libre: boolean;
}

const LIBELLES: Record<Segment['etat'], string> = {
  libre: 'Libre',
  occupe: 'Occupé',
  indisponible: 'Indisponible',
};

/**
 * US08 : frise de disponibilité. Une ligne par salle, une colonne par heure ; segments libres / occupés /
 * indisponibles ; sélection d'un créneau par glisser (tracer, déplacer, étirer) ou au clavier sur les poignées.
 * La sélection est émise en continu pour que les résultats se mettent à jour pendant le geste.
 */
@Component({
  selector: 'app-availability-timeline',
  imports: [MatIconModule],
  templateUrl: './availability-timeline.html',
  styleUrl: './availability-timeline.scss',
})
export class AvailabilityTimeline {
  readonly salles = input.required<SalleDisponibilite[]>();
  readonly heureMin = input.required<number>();
  readonly heureMax = input.required<number>();
  readonly selection = input.required<Selection>();
  /** Identifiants des salles libres sur la sélection. */
  readonly libres = input.required<Set<number>>();
  readonly selectionChange = output<Selection>();
  readonly salleClick = output<SalleDisponibilite>();

  private readonly axis = viewChild.required<ElementRef<HTMLElement>>('axis');

  protected readonly libelles = LIBELLES;
  protected readonly hhmm = hhmm;
  protected readonly imageUrl = sallePhotoUrl;
  protected readonly dragging = signal<Mode | null>(null);

  private origine = { minute: 0, selection: { debut: 0, fin: 0 } };

  protected readonly heures = computed(() => {
    const result: number[] = [];
    for (let h = Math.ceil(this.heureMin() / 60) * 60; h <= this.heureMax(); h += 60) {
      result.push(h);
    }
    return result;
  });

  protected readonly lignes = computed<Ligne[]>(() =>
    this.salles().map((dispo) => ({
      dispo,
      segments: segments(dispo, this.heureMin(), this.heureMax()),
      libre: this.libres().has(dispo.salle.id),
    })),
  );

  /** Position (0-100 %) d'une minute sur la frise. */
  protected pct(minute: number): number {
    return ((minute - this.heureMin()) / (this.heureMax() - this.heureMin())) * 100;
  }

  protected largeur(debut: number, fin: number): number {
    return this.pct(fin) - this.pct(debut);
  }

  protected segmentTitre(s: Segment): string {
    return `${LIBELLES[s.etat]} · ${hhmm(s.debut)} – ${hhmm(s.fin)}`;
  }

  protected photoPrincipale(dispo: SalleDisponibilite): string | null {
    const photo = dispo.salle.photos.find((item) => item.principale) ?? dispo.salle.photos[0];
    return photo ? this.imageUrl(photo.url) : null;
  }

  // ---------------------------------------------------------------- Souris / tactile

  protected onPointerDown(event: PointerEvent, mode: Mode): void {
    if (event.button !== 0) {
      return;
    }
    const minute = this.minuteAt(event.clientX);
    if (minute === null) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.dragging.set(mode);
    this.origine = { minute, selection: { ...this.selection() } };
    if (mode === 'nouveau') {
      this.emettre(minute, minute + PAS_SELECTION);
    }
  }

  protected onPointerMove(event: PointerEvent): void {
    const mode = this.dragging();
    const minute = this.minuteAt(event.clientX);
    if (!mode || minute === null) {
      return;
    }
    const { debut, fin } = this.origine.selection;
    switch (mode) {
      case 'nouveau':
        this.emettre(Math.min(this.origine.minute, minute), Math.max(this.origine.minute, minute) + PAS_SELECTION);
        break;
      case 'debut':
        this.emettre(Math.min(minute, fin - PAS_SELECTION), fin);
        break;
      case 'fin':
        this.emettre(debut, Math.max(minute, debut + PAS_SELECTION));
        break;
      case 'deplacer': {
        const delta = minute - this.origine.minute;
        const decalage = Math.max(this.heureMin() - debut, Math.min(this.heureMax() - fin, delta));
        this.emettre(debut + decalage, fin + decalage);
        break;
      }
    }
  }

  protected onPointerUp(): void {
    this.dragging.set(null);
  }

  // ---------------------------------------------------------------- Clavier

  protected onHandleKey(event: KeyboardEvent, mode: 'debut' | 'fin' | 'deplacer'): void {
    const pas = event.key === 'ArrowRight' ? PAS_SELECTION : event.key === 'ArrowLeft' ? -PAS_SELECTION : 0;
    if (!pas) {
      return;
    }
    event.preventDefault();
    const { debut, fin } = this.selection();
    if (mode === 'debut') {
      this.emettre(Math.min(debut + pas, fin - PAS_SELECTION), fin);
    } else if (mode === 'fin') {
      this.emettre(debut, Math.max(fin + pas, debut + PAS_SELECTION));
    } else if (debut + pas >= this.heureMin() && fin + pas <= this.heureMax()) {
      this.emettre(debut + pas, fin + pas);
    }
  }

  /** Minute (arrondie au pas, bornée à la frise) sous le pointeur, ou null hors de la frise. */
  private minuteAt(clientX: number): number | null {
    const rect = this.axis().nativeElement.getBoundingClientRect();
    if (rect.width === 0) {
      return null;
    }
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const brut = this.heureMin() + ratio * (this.heureMax() - this.heureMin());
    return Math.floor(brut / PAS_SELECTION) * PAS_SELECTION;
  }

  private emettre(debut: number, fin: number): void {
    const d = Math.max(this.heureMin(), debut);
    const f = Math.min(this.heureMax(), fin);
    if (f - d < PAS_SELECTION) {
      return;
    }
    const courante = this.selection();
    if (courante.debut !== d || courante.fin !== f) {
      this.selectionChange.emit({ debut: d, fin: f });
    }
  }
}
