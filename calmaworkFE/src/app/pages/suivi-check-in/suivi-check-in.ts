import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import type { IScannerControls } from '@zxing/browser';

import { CheckInDashboard, CheckInScan, StatutPresence } from '../../models/check-in.models';
import { CheckInService } from '../../services/check-in.service';
import { Alert } from '../../shared/alert/alert';

@Component({
  selector: 'app-suivi-check-in',
  imports: [DatePipe, FormsModule, MatIconModule, MatProgressSpinnerModule, Alert],
  templateUrl: './suivi-check-in.html',
  styleUrl: './suivi-check-in.scss',
})
export class SuiviCheckIn implements OnDestroy {
  private readonly checkInService = inject(CheckInService);
  private readonly destroyRef = inject(DestroyRef);
  private controls?: IScannerControls;

  @ViewChild('video') private video?: ElementRef<HTMLVideoElement>;

  protected dateFiltre = this.dateLocale();
  protected salleFiltre = '';
  protected recherche = '';
  protected readonly dashboard = signal<CheckInDashboard | null>(null);
  protected readonly sallesDisponibles = signal<{ id: number; nom: string }[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly scanOuvert = signal(false);
  protected readonly scanEnCours = signal(false);
  protected readonly scanResultat = signal<CheckInScan | null>(null);
  protected readonly scanErreur = signal<string | null>(null);
  protected readonly confirmationEnCours = signal(false);
  protected readonly confirmationMessage = signal<string | null>(null);

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.loading.set(true);
    this.loadError.set(null);
    const salleId = this.salleFiltre ? Number(this.salleFiltre) : undefined;
    this.checkInService.dashboard(this.dateFiltre, salleId, this.recherche).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (data) => {
        this.dashboard.set(data);
        const rooms = new Map(this.sallesDisponibles().map((room) => [room.id, room.nom]));
        for (const reservation of data.reservations) rooms.set(reservation.salleId, reservation.salleNom);
        this.sallesDisponibles.set([...rooms.entries()]
          .map(([id, nom]) => ({ id, nom }))
          .sort((a, b) => a.nom.localeCompare(b.nom, 'fr')));
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loadError.set(this.messageErreur(error, 'Impossible de charger le suivi des présences.'));
        this.loading.set(false);
      },
    });
  }

  protected async ouvrirScanner(): Promise<void> {
    this.scanOuvert.set(true);
    this.scanResultat.set(null);
    this.scanErreur.set(null);
    this.confirmationMessage.set(null);
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    const video = this.video?.nativeElement;
    if (!video) {
      this.scanErreur.set('Aperçu caméra indisponible. Fermez puis rouvrez le scanner.');
      return;
    }

    try {
      const { BrowserQRCodeReader } = await import('@zxing/browser');
      const reader = new BrowserQRCodeReader();
      const controls = await reader.decodeFromVideoDevice(undefined, video, (result) => {
        if (result && !this.scanEnCours()) {
          this.rechercherQr(result.getText());
        }
      });
      this.controls = controls;
      if (!this.scanOuvert()) controls.stop();
    } catch {
      this.scanErreur.set('Impossible d’accéder à la caméra. Vérifiez son autorisation et réessayez.');
    }
  }

  protected fermerScanner(): void {
    this.scanOuvert.set(false);
    this.controls?.stop();
    this.controls = undefined;
  }

  protected confirmerArrivee(): void {
    const token = this.scanResultat()?.token;
    if (!token || this.confirmationEnCours()) return;
    this.confirmationEnCours.set(true);
    this.confirmationMessage.set(null);
    this.checkInService.confirmer(token).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (result) => {
        this.scanResultat.set({ ...result, token });
        this.confirmationMessage.set(result.message);
        this.confirmationEnCours.set(false);
        this.jouerRetourSonore(true);
        this.charger();
      },
      error: (error: unknown) => {
        this.scanErreur.set(this.messageErreur(error, 'Impossible d’enregistrer l’arrivée.'));
        this.confirmationEnCours.set(false);
        this.jouerRetourSonore(false);
      },
    });
  }

  protected statutLabel(statut: StatutPresence): string {
    switch (statut) {
      case 'PRESENT': return 'Présent';
      case 'ABSENT': return 'Absent';
      case 'NON_CONFIRMEE': return 'Non confirmée';
      case 'REFUSEE': return 'Refusée';
      default: return 'En attente';
    }
  }

  protected formatDate(iso: string): string {
    const [year, month, day] = iso.split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
  }

  protected initials(nom: string): string {
    return nom.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
  }

  private rechercherQr(token: string): void {
    this.scanEnCours.set(true);
    this.fermerScanner();
    this.scanErreur.set(null);
    this.checkInService.scan(token).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (result) => {
        this.scanResultat.set({ ...result, token });
        this.scanEnCours.set(false);
        this.jouerRetourSonore(result.peutConfirmer);
      },
      error: (error: unknown) => {
        this.scanErreur.set(this.messageErreur(error, 'QR Code invalide ou réservation introuvable.'));
        this.scanEnCours.set(false);
        this.jouerRetourSonore(false);
      },
    });
  }

  private messageErreur(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      if (typeof message === 'string' && message.trim()) return message;
      const fieldErrors = error.error?.fieldErrors;
      if (Array.isArray(fieldErrors)) {
        const fieldMessage = fieldErrors.find((item: unknown): item is { message: string } =>
          typeof item === 'object' && item !== null && 'message' in item && typeof item.message === 'string',
        );
        if (fieldMessage?.message) return fieldMessage.message;
      }
    }
    return fallback;
  }

  private jouerRetourSonore(valide: boolean): void {
    try {
      const audio = new AudioContext();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.frequency.value = valide ? 880 : 240;
      oscillator.connect(gain);
      gain.connect(audio.destination);
      gain.gain.value = 0.06;
      oscillator.start();
      oscillator.stop(audio.currentTime + 0.12);
      oscillator.onended = () => void audio.close();
    } catch {
      // Le retour visuel reste disponible si l’audio n’est pas pris en charge.
    }
  }

  private dateLocale(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  ngOnDestroy(): void {
    this.fermerScanner();
  }
}
