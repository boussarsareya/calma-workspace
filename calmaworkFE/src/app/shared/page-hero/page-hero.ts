import { NgOptimizedImage } from '@angular/common';
import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * En-tête des pages de l'espace gérant : pastille, titre, description, actions (contenu projeté)
 * et photo d'ambiance dans un arc. La photo est décorative : elle ne représente pas une salle précise.
 */
@Component({
  selector: 'app-page-hero',
  imports: [NgOptimizedImage, MatIconModule],
  templateUrl: './page-hero.html',
  styleUrl: './page-hero.scss',
})
export class PageHero {
  readonly eyebrow = input.required<string>();
  readonly eyebrowIcon = input('workspace_premium');
  readonly title = input.required<string>();
  readonly description = input('');
  readonly image = input('images/1.JPG');
}
