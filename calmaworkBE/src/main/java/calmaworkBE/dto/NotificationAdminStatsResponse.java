package calmaworkBE.dto;

public record NotificationAdminStatsResponse(
        long confirmationsSent,
        long remindersSent,
        long failures,
        long pending
) {
}
