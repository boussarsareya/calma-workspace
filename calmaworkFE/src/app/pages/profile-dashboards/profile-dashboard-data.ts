import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { MesReservations } from '../../models/reservation.models';
import { Salle } from '../../models/salle.models';
import { ReservationService } from '../../services/reservation.service';

@Injectable()
export class ProfileDashboardData {
  private readonly reservationsService = inject(ReservationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly reservations = signal<MesReservations | null>(null);
  readonly rooms = signal<Salle[] | null>(null);
  readonly reservationsError = signal(false);
  readonly roomsError = signal(false);

  roomFor(salleId: number): Salle | null {
    return this.rooms()?.find((room) => room.id === salleId) ?? null;
  }

  load(): void {
    this.reservationsError.set(false);
    this.roomsError.set(false);

    this.reservationsService
      .mesReservations()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => this.reservations.set(data),
        error: () => this.reservationsError.set(true),
      });

    this.reservationsService
      .listSallesReservables()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rooms) => this.rooms.set(rooms),
        error: () => this.roomsError.set(true),
      });
  }
}

export function formatDashboardDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function durationMinutes(start: string, end: string): number {
  const [startHour, startMinute] = start.split(':').map(Number);
  const [endHour, endMinute] = end.split(':').map(Number);
  return endHour * 60 + endMinute - (startHour * 60 + startMinute);
}
