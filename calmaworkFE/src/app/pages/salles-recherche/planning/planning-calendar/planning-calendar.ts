import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { map } from 'rxjs';

import { Plage, Planning, SallePlanning, SelectionCreneau } from '../../../../models/planning.models';
import {
  HAUTEUR_PAS_PX,
  Position,
  creneauxDeLaPlage,
  debutsPossibles,
  finsPossibles,
  formatHeure,
  graduations,
  hauteurTotale,
  minutesDe,
  minutesPasseesSiAujourdhui,
  positionner,
  zonesFermees,
} from '../planning-geometry';
import { PlanningColumnHeader } from '../planning-column-header/planning-column-header';
import { PlanningSlot } from '../planning-slot/planning-slot';

/** Sous 960 px, la grille devient une liste de salles repliables (même point de rupture que la page). */
export const REQUETE_MOBILE = '(max-width: 959.98px)';

interface Bloc {
  plage: Plage;
  position: Position;
}

interface CreneauLibre extends Bloc {
  /** Plage libre (serveur) qui contient ce créneau de 30 min. */
  parent: Plage;
  passe: boolean;
}

interface Colonne {
  salle: SallePlanning;
  fermes: Bloc[];
  occupations: Bloc[];
  battements: Bloc[];
  libres: CreneauLibre[];
  /** Plages libres encore sélectionnables (vue mobile). */
  plagesLibres: Plage[];
  /** Alternative textuelle de la colonne pour les lecteurs d'écran. */
  resume: string;
}

function blocs(plages: Plage[], affichage: Plage): Bloc[] {
  return plages.flatMap((plage) => {
    const position = positionner(plage, affichage);
    return position ? [{ plage, position }] : [];
  });
}

function liste(plages: Plage[]): string {
  return plages.map((p) => `de ${p.debut} à ${p.fin}`).join(', ');
}

/**
 * Vue Jour du calendrier des disponibilités : une colonne par salle, axe des heures à gauche, en-têtes collants.
 * N'applique aucune règle métier : les plages libres, réservations et battements viennent du serveur ;
 * le composant les positionne et désactive les créneaux déjà passés.
 */
@Component({
  selector: 'app-planning-calendar',
  imports: [MatIconModule, PlanningColumnHeader, PlanningSlot],
  templateUrl: './planning-calendar.html',
  styleUrl: './planning-calendar.scss',
  host: { '[style.--pas.px]': 'pasPx' },
})
export class PlanningCalendar {
  readonly planning = input.required<Planning>();
  /** Heure courante (rafraîchie par la page) : ligne « maintenant » et créneaux passés. */
  readonly maintenant = input.required<Date>();
  readonly selection = input<SelectionCreneau | null>(null);

  readonly choisir = output<SelectionCreneau>();

  protected readonly pasPx = HAUTEUR_PAS_PX;

  protected readonly mobile = toSignal(
    inject(BreakpointObserver).observe(REQUETE_MOBILE).pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  protected readonly affichage = computed(() => this.planning().plageAffichage);
  protected readonly hauteur = computed(() => hauteurTotale(this.affichage()));
  protected readonly graduations = computed(() => graduations(this.affichage()));
  protected readonly colonnesCss = computed(
    () => `var(--axe-largeur) repeat(${this.planning().salles.length}, minmax(var(--colonne-min), 1fr))`,
  );

  protected readonly pasAvant = computed(() => minutesPasseesSiAujourdhui(this.planning().date, this.maintenant()));

  /** Ligne de l'heure actuelle : seulement si la date affichée est aujourd'hui et l'heure dans la plage. */
  protected readonly ligneMaintenant = computed(() => {
    const minutes = this.pasAvant();
    if (minutes === null) {
      return null;
    }
    const position = positionner({ debut: formatHeure(minutes), fin: formatHeure(minutes + 1) }, this.affichage());
    return position ? { top: position.top, libelle: formatHeure(minutes) } : null;
  });

  protected readonly colonnes = computed<Colonne[]>(() => {
    const affichage = this.affichage();
    const pasAvant = this.pasAvant();
    return this.planning().salles.map((salle) => {
      const libres: CreneauLibre[] = salle.creneauxLibres.flatMap((parent) =>
        creneauxDeLaPlage(parent).flatMap((plage) => {
          const position = positionner(plage, affichage);
          const passe = pasAvant !== null && minutesDe(plage.debut) < pasAvant;
          return position ? [{ plage, position, parent, passe }] : [];
        }),
      );
      const plagesLibres = salle.creneauxLibres.filter((p) => debutsPossibles(p, pasAvant).length > 0);
      const resume =
        `${salle.nom} : ` +
        (plagesLibres.length ? `libre ${liste(plagesLibres)}` : 'aucun créneau libre') +
        (salle.occupations.length ? `. Occupée ${liste(salle.occupations)}` : '') +
        `. Ouverte de ${salle.regle.heureOuverture} à ${salle.regle.heureFermeture}.`;
      return {
        salle,
        fermes: blocs(zonesFermees(salle.regle.heureOuverture, salle.regle.heureFermeture, affichage), affichage),
        occupations: blocs(salle.occupations, affichage),
        battements: blocs(salle.blocagesBattement, affichage),
        libres,
        plagesLibres,
        resume,
      };
    });
  });

  /** Mise en évidence de la plage choisie dans sa colonne. */
  protected readonly positionSelection = computed(() => {
    const s = this.selection();
    return s ? positionner({ debut: s.debut, fin: s.fin }, this.affichage()) : null;
  });

  protected estSelectionne(salle: SallePlanning, creneau: Plage): boolean {
    const s = this.selection();
    return !!s && s.salle.id === salle.id && minutesDe(creneau.debut) >= minutesDe(s.debut) && minutesDe(creneau.fin) <= minutesDe(s.fin);
  }

  /** Clic sur un créneau de 30 min : sélection d'une heure par défaut (ou moins si la plage / la règle l'imposent). */
  protected choisirCreneau(salle: SallePlanning, parent: Plage, debut: string): void {
    const fins = finsPossibles(debut, parent, salle.regle.dureeMaxMinutes);
    if (fins.length === 0) {
      return;
    }
    this.choisir.emit({ salle, date: this.planning().date, plage: parent, debut, fin: fins[Math.min(1, fins.length - 1)] });
  }

  /** Vue mobile : une pastille par plage libre, sélection à partir de son premier début encore possible. */
  protected choisirPlage(salle: SallePlanning, plage: Plage): void {
    const debut = debutsPossibles(plage, this.pasAvant())[0];
    if (debut) {
      this.choisirCreneau(salle, plage, debut);
    }
  }
}
