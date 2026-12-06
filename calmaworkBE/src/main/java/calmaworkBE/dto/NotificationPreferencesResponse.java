package calmaworkBE.dto;

import calmaworkBE.entities.NotificationPreference;

public record NotificationPreferencesResponse(
        boolean confirmationInApp,
        boolean confirmationEmail,
        boolean reminderInApp,
        boolean reminderEmail,
        boolean reminder24h,
        boolean reminder2h,
        boolean reminder30m,
        boolean pushEnabled
) {
    public static NotificationPreferencesResponse from(NotificationPreference p) {
        return new NotificationPreferencesResponse(
                p.isConfirmationInApp(), p.isConfirmationEmail(),
                p.isReminderInApp(), p.isReminderEmail(),
                p.isReminder24h(), p.isReminder2h(), p.isReminder30m(), p.isPushEnabled());
    }
}
