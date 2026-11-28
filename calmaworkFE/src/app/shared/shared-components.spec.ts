import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { NotFound } from '../pages/not-found/not-found';
import { ConfirmDialogService } from '../services/confirm-dialog.service';
import { NotificationService } from '../services/notification.service';
import { Alert } from './alert/alert';
import { EmptyState } from './empty-state/empty-state';
import { Footer } from './footer/footer';
import { LoadingState } from './loading-state/loading-state';
import { ROOM_STATUS_STYLES, RoomStatus, StatusBadge } from './status-badge/status-badge';

@Component({
  imports: [Alert, EmptyState],
  template: `
    <app-alert type="success" testId="ok">Bravo</app-alert>
    <app-alert type="error">Oups</app-alert>
    <app-empty-state title="Aucune salle" message="Ajoutez-en une">
      <button id="action">Ajouter</button>
    </app-empty-state>
  `,
})
class Host {}

describe('Composants partagés', () => {
  describe('StatusBadge', () => {
    const statuses = Object.keys(ROOM_STATUS_STYLES) as RoomStatus[];

    it.each(statuses)('%s : affiche une icône ET un libellé (jamais la couleur seule)', (status) => {
      const fixture = TestBed.createComponent(StatusBadge);
      fixture.componentRef.setInput('status', status);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;

      expect(el.querySelector('mat-icon')?.textContent?.trim()).toBe(ROOM_STATUS_STYLES[status].icon);
      expect(el.textContent).toContain(ROOM_STATUS_STYLES[status].label);
    });

    it('chaque statut a une icône et un libellé distincts', () => {
      const icons = new Set(statuses.map((s) => ROOM_STATUS_STYLES[s].icon));
      const labels = new Set(statuses.map((s) => ROOM_STATUS_STYLES[s].label));
      expect(icons.size).toBe(statuses.length);
      expect(labels.size).toBe(statuses.length);
    });
  });

  describe('Alert et EmptyState', () => {
    it('Alert : annonce les erreurs (role=alert) et les autres messages poliment (role=status)', () => {
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      const roles = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.alert')).map((a) =>
        a.getAttribute('role'),
      );

      expect(roles).toEqual(['status', 'alert']);
      expect(
        (fixture.nativeElement as HTMLElement).querySelector('[data-testid="ok"]')?.textContent,
      ).toBe('Bravo');
    });

    it('EmptyState : affiche titre, message et actions projetées', () => {
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;

      expect(el.querySelector('.empty__title')?.textContent).toContain('Aucune salle');
      expect(el.querySelector('.empty__message')?.textContent).toContain('Ajoutez-en une');
      expect(el.querySelector('.empty__actions #action')).not.toBeNull();
    });
  });

  describe('LoadingState', () => {
    it('est annoncé aux lecteurs d\'écran avec un libellé visible', () => {
      const fixture = TestBed.createComponent(LoadingState);
      fixture.componentRef.setInput('label', 'Chargement des salles…');
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;

      expect(el.querySelector('[role="status"]')).not.toBeNull();
      expect(el.textContent).toContain('Chargement des salles…');
    });
  });

  describe('Footer et page 404', () => {
    it('Footer : affiche l\'année courante', () => {
      const fixture = TestBed.createComponent(Footer);
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain(String(new Date().getFullYear()));
    });

    it('404 : titre et lien de retour vers l\'accueil', () => {
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      const fixture = TestBed.createComponent(NotFound);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;

      expect(el.querySelector('h1')?.textContent).toContain('Page introuvable');
      expect(el.querySelector('a')?.getAttribute('href')).toBe('/accueil');
    });
  });

  describe('Services', () => {
    it('ConfirmDialogService : émet true seulement si l\'utilisateur confirme', () => {
      const afterClosed = vi.fn();
      TestBed.configureTestingModule({
        providers: [{ provide: MatDialog, useValue: { open: () => ({ afterClosed }) } }],
      });
      const service = TestBed.inject(ConfirmDialogService);
      const results: boolean[] = [];

      afterClosed.mockReturnValue(of(true));
      service.confirm({ title: 't', message: 'm' }).subscribe((r) => results.push(r));
      afterClosed.mockReturnValue(of(false));
      service.confirm({ title: 't', message: 'm' }).subscribe((r) => results.push(r));
      afterClosed.mockReturnValue(of(undefined)); // Échap ou clic à l'extérieur
      service.confirm({ title: 't', message: 'm' }).subscribe((r) => results.push(r));

      expect(results).toEqual([true, false, false]);
    });

    it('NotificationService : l\'erreur reste affichée plus longtemps que le succès', () => {
      const open = vi.fn();
      TestBed.configureTestingModule({ providers: [{ provide: MatSnackBar, useValue: { open } }] });
      const service = TestBed.inject(NotificationService);

      service.success('ok');
      service.error('ko');

      const [, , successConfig] = open.mock.calls[0];
      const [, , errorConfig] = open.mock.calls[1];
      expect(successConfig.panelClass).toContain('snack--success');
      expect(errorConfig.panelClass).toContain('snack--error');
      expect(errorConfig.duration).toBeGreaterThan(successConfig.duration);
    });
  });
});
