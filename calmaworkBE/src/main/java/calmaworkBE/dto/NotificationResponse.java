package calmaworkBE.dto;

import calmaworkBE.entities.Notification;

import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        Long reservationId,
        String title,
        String message,
        String type,
        String channel,
        String status,
        boolean read,
        LocalDateTime scheduledAt,
        LocalDateTime sentAt,
        LocalDateTime createdAt,
        int retryCount,
        String errorMessage,
        String recipient
) {
    public static NotificationResponse from(Notification n, boolean includeRecipient) {
        return new NotificationResponse(
                n.getId(),
                n.getReservation() == null ? null : n.getReservation().getId(),
                n.getTitle(),
                n.getMessage(),
                n.getNotificationType().name(),
                n.getChannel().name(),
                n.getStatus().name(),
                n.isRead(),
                n.getScheduledAt(),
                n.getSentAt(),
                n.getCreatedAt(),
                n.getRetryCount(),
                n.getErrorMessage(),
                includeRecipient ? n.getUser().getEmail() : null
        );
    }
}
