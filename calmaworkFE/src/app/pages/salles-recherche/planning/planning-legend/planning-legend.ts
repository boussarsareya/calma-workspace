import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export type EtatCreneau = 'libre' | 'occupe' | 'attente' | 'ferme' | 'battement';

/**
 * Icône et libellés de chaque état (jamais la couleur seule), partagés par la légende et les blocs.
 * « En attente » est prêt pour les réservations à statut (US ultérieure) : le serveur n'en renvoie pas encore.
 */
export const ETATS: Record<EtatCreneau, { legende: string; bloc: string; icone: string; aide: string }> = {
  libre: { legende: 'Disponible', bloc: 'Disponible', icone: 'check_circle', aide: 'Cliquez pour choisir ce créneau' },
  occupe: { legende: 'Occupé', bloc: 'Occupé', icone: 'event_busy', aide: 'Déjà réservé' },
  attente: { legende: 'En attente', bloc: 'En attente', icone: 'pending', aide: 'Réservation en attente de confirmation' },
  ferme: { legende: 'Indisponible', bloc: 'Fermé', icone: 'block', aide: "Hors des horaires d'ouverture" },
  battement: { legende: 'Pause / Battement', bloc: 'Pause', icone: 'hourglass_bottom', aide: 'Pause obligatoire entre deux réservations' },
};

/** Légende compacte du calendrier des disponibilités, en badges. */
@Component({
  selector: 'app-planning-legend',
  imports: [MatIconModule],
  templateUrl: './planning-legend.html',
  styleUrl: './planning-legend.scss',
})
export class PlanningLegend {
  protected readonly etats = (Object.keys(ETATS) as EtatCreneau[]).map((cle) => ({ cle, ...ETATS[cle] }));
}
