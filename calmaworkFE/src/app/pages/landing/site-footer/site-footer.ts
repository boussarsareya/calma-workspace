import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { Logo } from '../../../shared/logo/logo';
import { CONTACT, SITE_LINKS } from '../landing.data';

/** Pied de page du site public (ancre #contact). */
@Component({
  selector: 'app-site-footer',
  imports: [MatIconModule, RouterLink, Logo],
  templateUrl: './site-footer.html',
  styleUrl: './site-footer.scss',
})
export class SiteFooter {
  protected readonly links = SITE_LINKS;
  protected readonly contact = CONTACT;
  protected readonly year = new Date().getFullYear();
}
