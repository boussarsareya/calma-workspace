import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export type EtatCreneau = 'libre' | 'occupe' | 'battement' | 'ferme';

/** Icône et libellé de chaque état : jamais la couleur seule (partagés par la légende et les blocs). */
export const ETATS: Record<EtatCreneau, { libelle: string; icone: string; aide: string }> = {
  libre: { libelle: 'Libre', icone: 'check_circle', aide: 'Cliquez pour choisir ce créneau' },
  occupe: { libelle: 'Occupé', icone: 'event_busy', aide: 'Déjà réservé' },
  battement: { libelle: 'Battement', icone: 'hourglass_bottom', aide: 'Pause obligatoire entre deux réservations' },
  ferme: { libelle: 'Fermé', icone: 'block', aide: "Hors des horaires d'ouverture" },
};

/** Légende compacte du calendrier des disponibilités. */
@Component({
  selector: 'app-planning-legend',
  imports: [MatIconModule],
  templateUrl: './planning-legend.html',
  styleUrl: './planning-legend.scss',
})
export class PlanningLegend {
  protected readonly etats = (Object.keys(ETATS) as EtatCreneau[]).map((cle) => ({ cle, ...ETATS[cle] }));
}
