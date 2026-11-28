import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

/** Affichée quand l'utilisateur est connecté mais n'a pas le rôle requis (guard par rôle ou réponse 403). */
@Component({
  selector: 'app-access-denied',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './access-denied.html',
  styleUrl: './access-denied.scss',
})
export class AccessDenied {}
