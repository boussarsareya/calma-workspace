package calmaworkBE.dto;

public record NotificationPreferencesRequest(
        boolean confirmationInApp,
        boolean confirmationEmail,
        boolean reminderInApp,
        boolean reminderEmail,
        boolean reminder24h,
        boolean reminder2h,
        boolean reminder30m,
        boolean pushEnabled
) {
}
