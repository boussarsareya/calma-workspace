package calmaworkBE.service.impl;

import calmaworkBE.dao.NotificationPreferenceRepository;
import calmaworkBE.dao.NotificationRepository;
import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.entities.Notification;
import calmaworkBE.entities.NotificationPreference;
import calmaworkBE.entities.Reservation;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.NotificationChannel;
import calmaworkBE.entities.enums.NotificationStatus;
import calmaworkBE.entities.enums.NotificationType;
import calmaworkBE.entities.enums.StatutPaiement;
import calmaworkBE.entities.enums.StatutReservation;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ReservationNotificationService {
    private static final List<NotificationType> REMINDER_TYPES = List.of(
            NotificationType.RESERVATION_REMINDER_24H,
            NotificationType.RESERVATION_REMINDER_2H,
            NotificationType.RESERVATION_REMINDER_30M);

    private final NotificationRepository notificationRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final NotificationProperties settings;
    private final ReservationRepository reservationRepository;
    private final Clock clock;

    @Transactional
    public void reservationCreee(Reservation reservation) {
        if (reservation.getStatut() == StatutReservation.CONFIRMEE && estPaiementConfirme(reservation)) {
            confirmer(reservation);
        }
    }

    @Transactional
    public void reservationConfirmee(Reservation reservation) {
        if (reservation.getStatut() == StatutReservation.CONFIRMEE && estPaiementConfirme(reservation)) {
            planifierEvenement(reservation, NotificationType.RESERVATION_CONFIRMATION, "initial");
            planifierRappels(reservation);
        }
    }

    @Transactional
    public void paiementConfirme(Reservation reservation) {
        reservationConfirmee(reservation);
    }

    @Transactional
    public void reservationModifiee(Reservation reservation) {
        annulerRappelsEnAttente(reservation);
        if (reservation.getStatut() == StatutReservation.CONFIRMEE) {
            planifierEvenement(reservation, NotificationType.RESERVATION_MODIFIED, "mod:" + UUID.randomUUID());
            if (estPaiementConfirme(reservation)) planifierRappels(reservation);
        }
    }

    @Transactional
    public void reservationAnnulee(Reservation reservation) {
        annulerRappelsEnAttente(reservation);
        if (reservation.getUser() != null) {
            planifierEvenement(reservation, NotificationType.RESERVATION_CANCELLED, "cancelled");
        }
    }

    NotificationPreference preference(User user) {
        return preferenceRepository.findByUserId(user.getId())
                .orElseGet(() -> preferenceParDefaut(user));
    }

    private void confirmer(Reservation reservation) {
        planifierEvenement(reservation, NotificationType.RESERVATION_CONFIRMATION, "initial");
        planifierRappels(reservation);
    }

    private void planifierRappels(Reservation reservation) {
        if (!settings.isRemindersEnabled() || reservation.getUser() == null) return;

        NotificationPreference preference = preference(reservation.getUser());
        LocalDateTime debut = reservation.getDateDebut();
        programmerRappel(reservation, preference, NotificationType.RESERVATION_REMINDER_24H,
                settings.getReminder24hMinutes(), preference.isReminder24h(), debut);
        programmerRappel(reservation, preference, NotificationType.RESERVATION_REMINDER_2H,
                settings.getReminder2hMinutes(), preference.isReminder2h(), debut);
        programmerRappel(reservation, preference, NotificationType.RESERVATION_REMINDER_30M,
                settings.getReminder30mMinutes(), preference.isReminder30m(), debut);
    }

    private void programmerRappel(Reservation reservation, NotificationPreference preference,
                                  NotificationType type, int minutes,
                                  boolean enabled, LocalDateTime debut) {
        if (!enabled) return;
        LocalDateTime scheduledAt = debut.minusMinutes(minutes);
        if (!scheduledAt.isAfter(maintenant())) return;
        programmerCanal(reservation, type, NotificationChannel.IN_APP, preference.isReminderInApp(),
                settings.isInAppEnabled(), scheduledAt, "reminder:" + debut);
        programmerCanal(reservation, type, NotificationChannel.EMAIL, preference.isReminderEmail(),
                settings.isEmailEnabled(), scheduledAt, "reminder:" + debut);
    }

    private void planifierEvenement(Reservation reservation, NotificationType type, String eventKey) {
        User user = reservation.getUser();
        if (user == null) return;
        NotificationPreference preference = preference(user);
        boolean confirmation = type == NotificationType.RESERVATION_CONFIRMATION;
        boolean inAppPreference = confirmation ? preference.isConfirmationInApp() : true;
        boolean emailPreference = confirmation ? preference.isConfirmationEmail() : true;
        programmerCanal(reservation, type, NotificationChannel.IN_APP, inAppPreference,
                settings.isInAppEnabled(), maintenant(), eventKey);
        programmerCanal(reservation, type, NotificationChannel.EMAIL, emailPreference,
                settings.isEmailEnabled(), maintenant(), eventKey);
    }

    private void programmerCanal(Reservation reservation, NotificationType type, NotificationChannel channel,
                                 boolean preferenceEnabled, boolean globallyEnabled,
                                 LocalDateTime scheduledAt, String eventKey) {
        if (!preferenceEnabled || !globallyEnabled) return;
        String key = reservation.getId() + ":" + type.name() + ":" + channel.name() + ":" + eventKey;
        Notification notification = notificationRepository.findByDeliveryKey(key)
                .orElseGet(() -> Notification.builder()
                        .user(reservation.getUser())
                        .reservation(reservation)
                        .notificationType(type)
                        .channel(channel)
                        .deliveryKey(key)
                        .build());
        if (notification.getStatus() == NotificationStatus.SENT
                || notification.getStatus() == NotificationStatus.PENDING
                || notification.getStatus() == NotificationStatus.PROCESSING) return;

        notification.setUser(reservation.getUser());
        notification.setReservation(reservation);
        notification.setNotificationType(type);
        notification.setChannel(channel);
        notification.setTitle(titre(type, reservation));
        int minutesBeforeStart = REMINDER_TYPES.contains(type)
                ? (int) java.time.Duration.between(scheduledAt, reservation.getDateDebut()).toMinutes() : 0;
        notification.setMessage(message(type, reservation, minutesBeforeStart));
        notification.setStatus(NotificationStatus.PENDING);
        notification.setScheduledAt(scheduledAt);
        notification.setRead(false);
        notification.setSentAt(null);
        notification.setRetryCount(0);
        notification.setErrorMessage(null);
        notificationRepository.save(notification);
    }

    private void annulerRappelsEnAttente(Reservation reservation) {
        List<Notification> rappels = notificationRepository.findByReservationAndTypesAndStatuses(
                reservation.getId(), REMINDER_TYPES, List.of(NotificationStatus.PENDING, NotificationStatus.FAILED));
        rappels.forEach(notification -> notification.setStatus(NotificationStatus.CANCELLED));
        notificationRepository.saveAll(rappels);
    }

    private String titre(NotificationType type, Reservation reservation) {
        return switch (type) {
            case RESERVATION_CONFIRMATION -> "Réservation confirmée";
            case RESERVATION_REMINDER_24H, RESERVATION_REMINDER_2H, RESERVATION_REMINDER_30M ->
                    "Rappel : " + reservation.getSalle().getNom();
            case RESERVATION_MODIFIED -> "Réservation modifiée";
            case RESERVATION_CANCELLED -> "Réservation annulée";
        };
    }

    private String message(NotificationType type, Reservation reservation, int minutesBeforeStart) {
        String slot = "%s, de %s à %s".formatted(
                reservation.getDateDebut().toLocalDate(),
                reservation.getDateDebut().toLocalTime(),
                reservation.getDateFin().toLocalTime());
        return switch (type) {
            case RESERVATION_CONFIRMATION -> "Votre réservation " + reservation.getId() + " à "
                    + reservation.getSalle().getNom() + " est confirmée (" + slot + "). Paiement : "
                    + reservation.getStatutPaiement() + ".";
            case RESERVATION_REMINDER_24H, RESERVATION_REMINDER_2H, RESERVATION_REMINDER_30M ->
                    "Votre séance à " + reservation.getSalle().getNom() + " commence dans environ "
                            + EmailService.formaterDelai(minutesBeforeStart) + " (" + slot + ").";
            case RESERVATION_MODIFIED -> "Votre réservation " + reservation.getId() + " a été modifiée : "
                    + reservation.getSalle().getNom() + " (" + slot + ").";
            case RESERVATION_CANCELLED -> "Votre réservation " + reservation.getId() + " à "
                    + reservation.getSalle().getNom() + " (" + slot + ") a été annulée.";
        };
    }

    private NotificationPreference preferenceParDefaut(User user) {
        return preferenceRepository.save(NotificationPreference.builder().user(user).build());
    }

    private boolean estPaiementConfirme(Reservation reservation) {
        return reservation.getStatutPaiement() == StatutPaiement.PAYE;
    }

    private LocalDateTime maintenant() {
        return LocalDateTime.now(clock.withZone(ZoneId.of(settings.getTimezone())));
    }
}
