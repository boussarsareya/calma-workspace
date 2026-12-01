import { NgOptimizedImage } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { TYPE_SALLE_ICONS, equipementIcon } from '../../models/equipement-icons';
import { formatDuree, toMinutes } from '../../models/regle-reservation.models';
import { Reservation } from '../../models/reservation.models';
import {
  Alternative,
  Criteres,
  DisponibilitesJour,
  PAS_SELECTION,
  SalleDisponibilite,
  Selection,
  TRI_OPTIONS,
  Tri,
  alternatives,
  correspond,
  estLibre,
  hhmm,
  prixEstime,
  prochaineDisponibilite,
  sallesProches,
  trier,
} from '../../models/room-finder.models';
import { SALLE_IMAGES } from '../../models/salle-images';
import { TypeSalle } from '../../models/salle.models';
import { formatMontant } from '../../models/tarif.models';
import { NotificationService } from '../../services/notification.service';
import { ReservationService } from '../../services/reservation.service';
import { Alert } from '../../shared/alert/alert';
import { ReservationDialog, ReservationDialogData } from '../../shared/reservation-dialog/reservation-dialog';
import { AvailabilityTimeline } from './availability-timeline/availability-timeline';

/** Libellés courts des types pour les filtres. */
const TYPES: readonly { value: TypeSalle; label: string }[] = [
  { value: 'SALLE_INDIVIDUELLE', label: 'Individuelle' },
  { value: 'SALLE_REVISION', label: 'Révision' },
  { value: 'SALLE_REUNION', label: 'Réunion' },
  { value: 'SALLE_FORMATION_GROUPE', label: 'Formation' },
];

const DUREES = [30, 60, 90, 120, 180, 240, 300, 360, 480];
const PARTICIPANTS_MAX = 20;

/**
 * US08 : recherche de salles. Filtres à gauche (date, créneau, durée, participants, type, équipements), frise de
 * disponibilité de toutes les salles du jour, résultats triables avec un « meilleur choix », et suggestions si
 * aucune salle n'est libre. La réservation passe par le panneau US09 / US13 (créneau pré-sélectionné).
 */
@Component({
  selector: 'app-reserver',
  imports: [NgOptimizedImage, MatIconModule, MatProgressSpinnerModule, Alert, AvailabilityTimeline],
  templateUrl: './reserver.html',
  styleUrl: './reserver.scss',
})
export class Reserver {
  private readonly reservationService = inject(ReservationService);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly types = TYPES;
  protected readonly triOptions = TRI_OPTIONS;
  protected readonly participantsMax = PARTICIPANTS_MAX;
  protected readonly images = SALLE_IMAGES;
  protected readonly typeIcons = TYPE_SALLE_ICONS;
  protected readonly equipementIcon = equipementIcon;
  protected readonly hhmm = hhmm;
  protected readonly formatDuree = formatDuree;
  protected readonly today = isoToday();

  // ---------------------------------------------------------------- Critères
  protected readonly date = signal(this.today);
  protected readonly selection = signal<Selection>({ debut: 10 * 60, fin: 11 * 60 });
  protected readonly participants = signal(1);
  protected readonly typesChoisis = signal<TypeSalle[]>([]);
  protected readonly equipementsChoisis = signal<string[]>([]);
  protected readonly tri = signal<Tri>('pertinence');
  /** Faux tant que l'utilisateur n'a pas choisi d'heure : le créneau par défaut suit alors la date. */
  private selectionManuelle = false;

  // ---------------------------------------------------------------- Données
  protected readonly dispo = signal<DisponibilitesJour | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly details = signal<Set<number>>(new Set());

  protected readonly heureMin = computed(() => toMinutes(this.dispo()?.heureMin) ?? 8 * 60);
  protected readonly heureMax = computed(() => toMinutes(this.dispo()?.heureMax) ?? 20 * 60);
  protected readonly duree = computed(() => this.selection().fin - this.selection().debut);

  protected readonly criteres = computed<Criteres>(() => ({
    participants: this.participants(),
    types: this.typesChoisis(),
    equipements: this.equipementsChoisis(),
  }));

  /** Équipements proposés en filtre : ceux des salles existantes. */
  protected readonly equipementsDisponibles = computed(() => {
    const noms = new Map<string, string>();
    for (const d of this.dispo()?.salles ?? []) {
      d.salle.equipements.forEach((e) => noms.set(e.nom.toLowerCase(), e.nom));
    }
    return [...noms.values()].sort((a, b) => a.localeCompare(b));
  });

  /** Salles qui correspondent aux critères (capacité, type, équipements), quel que soit l'horaire. */
  protected readonly lignes = computed(() => (this.dispo()?.salles ?? []).filter((d) => correspond(d, this.criteres())));
  protected readonly masquees = computed(() => (this.dispo()?.salles.length ?? 0) - this.lignes().length);

  protected readonly libres = computed(
    () => new Set(this.lignes().filter((d) => estLibre(d, this.selection())).map((d) => d.salle.id)),
  );

  protected readonly resultats = computed(() =>
    trier(this.lignes().filter((d) => this.libres().has(d.salle.id)), this.tri(), this.participants(), this.duree()),
  );

  protected readonly meilleurId = computed(
    () => trier(this.resultats(), 'pertinence', this.participants(), this.duree())[0]?.salle.id ?? null,
  );

  protected readonly suggestions = computed(() => {
    const s = this.selection();
    return {
      alternatives: alternatives(this.lignes(), s),
      prochaine: prochaineDisponibilite(this.lignes(), s),
      proches: sallesProches(this.dispo()?.salles ?? [], this.criteres(), s),
    };
  });

  /** Options des listes d'heures (pas de 30 min sur l'amplitude de la frise). */
  protected readonly heuresDebut = computed(() => range(this.heureMin(), this.heureMax() - PAS_SELECTION));
  protected readonly heuresFin = computed(() => range(this.selection().debut + PAS_SELECTION, this.heureMax()));
  protected readonly durees = computed(() => {
    const max = this.heureMax() - this.selection().debut;
    const liste = DUREES.filter((d) => d <= max);
    return liste.includes(this.duree()) ? liste : [...liste, this.duree()].sort((a, b) => a - b);
  });

  constructor() {
    this.load();
  }

  // ---------------------------------------------------------------- Chargement
  protected load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.reservationService
      .disponibilites(this.date())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (d) => {
          this.dispo.set(d);
          this.loading.set(false);
          this.ajusterSelection();
        },
        error: () => {
          this.loading.set(false);
          this.loadError.set('Impossible de charger les disponibilités.');
        },
      });
  }

  // ---------------------------------------------------------------- Filtres
  protected setDate(value: string): void {
    if (!value || value < this.today || value === this.date()) {
      return;
    }
    this.date.set(value);
    this.load();
  }

  protected setDebut(value: string): void {
    const debut = toMinutes(value);
    if (debut === null) {
      return;
    }
    // On garde la durée, bornée à la fermeture
    const duree = this.duree();
    this.choisir({ debut, fin: Math.min(this.heureMax(), debut + duree) });
  }

  protected setFin(value: string): void {
    const fin = toMinutes(value);
    if (fin !== null && fin > this.selection().debut) {
      this.choisir({ debut: this.selection().debut, fin });
    }
  }

  protected setDuree(value: string): void {
    const duree = Number(value);
    if (duree > 0) {
      this.choisir({ debut: this.selection().debut, fin: Math.min(this.heureMax(), this.selection().debut + duree) });
    }
  }

  protected setParticipants(value: number | string): void {
    const n = Math.round(Number(value));
    if (Number.isFinite(n)) {
      this.participants.set(Math.min(PARTICIPANTS_MAX, Math.max(1, n)));
    }
  }

  protected toggleType(type: TypeSalle): void {
    this.typesChoisis.update((t) => (t.includes(type) ? t.filter((x) => x !== type) : [...t, type]));
  }

  protected toggleEquipement(nom: string): void {
    this.equipementsChoisis.update((e) => (e.includes(nom) ? e.filter((x) => x !== nom) : [...e, nom]));
  }

  protected reinitialiser(): void {
    this.participants.set(1);
    this.typesChoisis.set([]);
    this.equipementsChoisis.set([]);
  }

  /** « Rechercher les salles » : les filtres s'appliquent en direct ; on amène l'utilisateur aux résultats. */
  protected rechercher(): void {
    document.getElementById('disponibilites')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  protected choisir(s: Selection): void {
    this.selectionManuelle = true;
    this.selection.set(s);
  }

  protected appliquerAlternative(a: Alternative): void {
    this.choisir(a.selection);
    document.getElementById(`salle-${a.salle.salle.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /** Clic sur une salle de la frise : sa carte si elle est libre, sinon son créneau libre le plus proche. */
  protected onSalleClick(d: SalleDisponibilite): void {
    if (this.libres().has(d.salle.id)) {
      document.getElementById(`salle-${d.salle.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const alt = alternatives([d], this.selection(), 1)[0];
    if (alt) {
      this.choisir(alt.selection);
    }
  }

  // ---------------------------------------------------------------- Résultats
  protected prix(d: SalleDisponibilite): string | null {
    const montant = prixEstime(d, this.duree());
    return montant === null ? null : formatMontant(montant, d.tarif?.devise);
  }

  protected tarifs(d: SalleDisponibilite): string | null {
    const t = d.tarif;
    return t && t.tarifHoraire != null && t.tarifJournalier != null
      ? `${formatMontant(t.tarifHoraire, t.devise)} / h · ${formatMontant(t.tarifJournalier, t.devise)} / jour`
      : null;
  }

  protected listeEquipements(d: SalleDisponibilite): string {
    return d.salle.equipements.map((e) => e.nom).join(', ') || '—';
  }

  protected toggleDetails(id: number): void {
    this.details.update((s) => {
      const next = new Set(s);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  protected reserver(d: SalleDisponibilite): void {
    const s = this.selection();
    this.dialog
      .open<ReservationDialog, ReservationDialogData, Reservation>(ReservationDialog, {
        data: { salle: d.salle, date: this.date(), heureDebut: hhmm(s.debut), heureFin: hhmm(s.fin) },
        panelClass: 'calma-drawer',
        position: { right: '0', top: '0' },
        height: '100dvh',
        width: 'min(100vw, 480px)',
        maxWidth: '100vw',
        autoFocus: false,
      })
      .afterClosed()
      .subscribe((reservation) => {
        if (reservation) {
          this.notifications.success(`Réservation confirmée : ${reservation.salleNom}, ${reservation.heureDebut} – ${reservation.heureFin}.`);
          this.load();
        }
      });
  }

  protected dateLongue(iso: string): string {
    const [y, mo, d] = iso.split('-').map(Number);
    const label = new Date(y, mo - 1, d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  /** Créneau par défaut : prochaine demi-heure ouverte (aujourd'hui) ou 10:00 ; 1 h ; toujours dans la frise. */
  private ajusterSelection(): void {
    const min = this.heureMin();
    const max = this.heureMax();
    let { debut, fin } = this.selection();
    if (!this.selectionManuelle) {
      const now = new Date();
      const plusTot = this.date() === this.today ? Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / PAS_SELECTION) * PAS_SELECTION : 0;
      debut = Math.max(min, plusTot, this.date() === this.today ? 0 : 10 * 60);
      fin = debut + 60;
    }
    debut = Math.min(Math.max(debut, min), max - PAS_SELECTION);
    fin = Math.min(Math.max(fin, debut + PAS_SELECTION), max);
    this.selection.set({ debut, fin });
  }
}

function range(debut: number, fin: number): string[] {
  const result: string[] = [];
  for (let m = Math.ceil(debut / PAS_SELECTION) * PAS_SELECTION; m <= fin; m += PAS_SELECTION) {
    result.push(hhmm(m));
  }
  return result;
}

function isoToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
