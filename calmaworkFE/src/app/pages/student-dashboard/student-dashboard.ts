import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';

import { PROFIL_OPTIONS } from '../../models/auth.models';
import { formatDuree, toMinutes } from '../../models/regle-reservation.models';
import {
  MesReservations,
  Reservation,
  STATUT_PAIEMENT_LABELS,
  STATUT_RESERVATION_LABELS,
} from '../../models/reservation.models';
import { Salle } from '../../models/salle.models';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { ReservationService } from '../../services/reservation.service';
import { Alert } from '../../shared/alert/alert';
import { ReservationDialog, ReservationDialogData } from '../../shared/reservation-dialog/reservation-dialog';
import { RoomPhotoGallery } from '../../shared/room-photo-gallery/room-photo-gallery';
import { ActivitePoint, ReservationsChart } from './reservations-chart/reservations-chart';

/** Catégories de salles recommandées, par taille de groupe. */
interface Categorie {
  id: 'focus' | 'collaboration' | 'formation';
  titre: string;
  capacite: string;
  usage: string;
  min: number;
  max: number;
}

const CATEGORIES: readonly Categorie[] = [
  {
    id: 'focus', titre: 'Salle Focus', capacite: '1–2 personnes', min: 1, max: 2,
    usage: 'Concentration, révisions en solo ou en binôme.',
  },
  {
    id: 'collaboration', titre: 'Salle Collaboration', capacite: '3–8 personnes', min: 3, max: 8,
    usage: 'Travail de groupe, projets et réunions.',
  },
  {
    id: 'formation', titre: 'Salle Formation', capacite: '9–20 personnes', min: 9, max: 20,
    usage: 'Ateliers, formations et présentations.',
  },
];

export interface Recommandation {
  categorie: Categorie;
  /** Salle réelle correspondant à la catégorie, ou null s'il n'y en a pas. */
  salle: Salle | null;
}

/** Disponibilité du jour d'une salle recommandée (US13). */
type Disponibilite = { etat: 'chargement' } | { etat: 'libre'; des: string } | { etat: 'complet' } | { etat: 'inconnue' };

const NB_MOIS = 6;

/**
 * Tableau de bord de l'inscrit (page /accueil) : accueil, statistiques, prochaine réservation, salles recommandées
 * et activité des 6 derniers mois. Toutes les données viennent de l'API (US09, US12, US13).
 */
@Component({
  selector: 'app-student-dashboard',
  imports: [RouterLink, MatIconModule, MatProgressSpinnerModule, Alert, ReservationsChart, RoomPhotoGallery],
  templateUrl: './student-dashboard.html',
  styleUrl: './student-dashboard.scss',
})
export class StudentDashboard {
  private readonly auth = inject(AuthService);
  private readonly reservationService = inject(ReservationService);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statutLabels = STATUT_RESERVATION_LABELS;
  protected readonly paiementLabels = STATUT_PAIEMENT_LABELS;
  protected readonly formatDuree = formatDuree;

  protected readonly prenom = computed(() => this.auth.currentUser()?.prenom || this.auth.currentUser()?.nom || '');
  protected readonly profilLabel = computed(() => {
    const profil = this.auth.currentUser()?.profil;
    return PROFIL_OPTIONS.find((p) => p.value === profil)?.label ?? 'Inscrit';
  });

  protected readonly data = signal<MesReservations | null>(null);
  protected readonly dataError = signal(false);
  protected readonly salles = signal<Salle[] | null>(null);
  protected readonly featuredSalle = computed(() => this.salles()?.[0] ?? null);
  protected readonly sallesError = signal(false);
  protected readonly disponibilites = signal<Record<number, Disponibilite>>({});

  // --- Statistiques ---
  protected readonly stats = computed(() => {
    const d = this.data();
    if (!d) {
      return null;
    }
    const actives = [...d.aVenir, ...d.passees].filter((r) => r.statut !== 'ANNULEE');
    const minutes = actives.reduce((s, r) => s + duree(r), 0);
    const aPayer = d.aVenir.filter((r) => r.statutPaiement === 'EN_ATTENTE').length;
    return {
      aVenir: d.aVenir.length,
      prochaineDate: d.aVenir[0] ? dateCourte(d.aVenir[0].date) : null,
      heures: formatDuree(minutes),
      minutes,
      terminees: d.passees.filter((r) => r.statut === 'TERMINEE').length,
      annulees: d.passees.filter((r) => r.statut === 'ANNULEE').length,
      aPayer,
    };
  });

  protected readonly prochaine = computed<Reservation | null>(() => this.data()?.aVenir[0] ?? null);
  protected readonly ensuite = computed<Reservation[]>(() => this.data()?.aVenir.slice(1, 3) ?? []);

  // --- Salles recommandées ---
  protected readonly recommandations = computed<Recommandation[] | null>(() => {
    const salles = this.salles();
    return salles ? recommander(salles) : null;
  });

  // --- Activité ---
  protected readonly activite = computed<ActivitePoint[] | null>(() => {
    const d = this.data();
    return d ? activiteParMois([...d.aVenir, ...d.passees], new Date()) : null;
  });

  constructor() {
    this.loadReservations();
    this.loadSalles();
  }

  protected loadReservations(): void {
    this.dataError.set(false);
    this.reservationService
      .mesReservations()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (d) => this.data.set(d),
        error: () => this.dataError.set(true),
      });
  }

  protected loadSalles(): void {
    this.sallesError.set(false);
    this.reservationService
      .listSallesReservables()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (salles) => {
          this.salles.set(salles);
          this.loadDisponibilites(recommander(salles));
        },
        error: () => this.sallesError.set(true),
      });
  }

  protected reserver(salle: Salle): void {
    this.dialog
      .open<ReservationDialog, ReservationDialogData, Reservation>(ReservationDialog, {
        data: { salle },
        panelClass: 'calma-drawer',
        position: { right: '0', top: '0' },
        height: '100dvh',
        width: 'min(100vw, 480px)',
        maxWidth: '100vw',
        autoFocus: '#date',
      })
      .afterClosed()
      .subscribe((reservation) => {
        if (reservation) {
          this.notifications.success(`Réservation confirmée : ${reservation.salleNom}, ${reservation.heureDebut} – ${reservation.heureFin}.`);
          this.loadReservations();
        }
      });
  }

  protected scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  protected dateLongue(iso: string): string {
    const label = toDate(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  protected dateCourte = dateCourte;

  protected dureeDe(r: Reservation): string {
    return formatDuree(duree(r));
  }

  /** « Aujourd'hui », « Demain », « Dans 5 jours ». */
  protected echeance(r: Reservation): string {
    const today = new Date();
    const jours = Math.round((toDate(r.date).getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86_400_000);
    return jours <= 0 ? 'Aujourd\'hui' : jours === 1 ? 'Demain' : `Dans ${jours} jours`;
  }

  protected participants(r: Reservation): string {
    return r.typeReservation === 'GROUPE' ? `${r.nombreParticipants} participants` : 'Individuelle · 1 participant';
  }

  protected dispo(salle: Salle): Disponibilite {
    return this.disponibilites()[salle.id] ?? { etat: 'chargement' };
  }

  protected salleForReservation(salleId: number): Salle | null {
    return this.salles()?.find((salle) => salle.id === salleId) ?? null;
  }

  /** Disponibilité du jour (créneaux valides US13) pour les salles recommandées. */
  private loadDisponibilites(recos: Recommandation[]): void {
    const today = isoToday();
    for (const { salle } of recos) {
      if (!salle) {
        continue;
      }
      this.reservationService
        .creneauxValides(salle.id, today, 1)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (c) =>
            this.setDispo(salle.id, c.creneaux.length ? { etat: 'libre', des: c.creneaux[0].heureDebut } : { etat: 'complet' }),
          error: () => this.setDispo(salle.id, { etat: 'inconnue' }),
        });
    }
  }

  private setDispo(id: number, d: Disponibilite): void {
    this.disponibilites.update((all) => ({ ...all, [id]: d }));
  }
}

/** Une salle réelle par catégorie : la plus petite qui convient, sans réutiliser une salle déjà proposée. */
export function recommander(salles: Salle[]): Recommandation[] {
  const prises = new Set<number>();
  return CATEGORIES.map((categorie) => {
    const salle =
      [...salles]
        .filter((s) => s.capacite >= categorie.min && s.capacite <= categorie.max && !prises.has(s.id))
        .sort((a, b) => a.capacite - b.capacite || a.nom.localeCompare(b.nom))[0] ?? null;
    if (salle) {
      prises.add(salle.id);
    }
    return { categorie, salle };
  });
}

/** Réservations non annulées par mois, sur les 6 derniers mois (mois en cours compris, réservations à venir incluses). */
export function activiteParMois(reservations: Reservation[], now: Date): ActivitePoint[] {
  const points: ActivitePoint[] = [];
  for (let i = NB_MOIS - 1; i >= 0; i--) {
    const mois = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const cle = `${mois.getFullYear()}-${String(mois.getMonth() + 1).padStart(2, '0')}`;
    const duMois = reservations.filter((r) => r.statut !== 'ANNULEE' && r.date.startsWith(cle));
    points.push({
      label: mois.toLocaleDateString('fr-FR', { month: 'short' }),
      labelLong: mois.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }),
      reservations: duMois.length,
      minutes: duMois.reduce((s, r) => s + duree(r), 0),
      courant: i === 0,
    });
  }
  return points;
}

function duree(r: Reservation): number {
  return (toMinutes(r.heureFin) ?? 0) - (toMinutes(r.heureDebut) ?? 0);
}

function toDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** « 2030-03-15 » -> « Ven. 15 mars ». */
function dateCourte(iso: string): string {
  const label = toDate(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function isoToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
