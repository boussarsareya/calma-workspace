package calmaworkBE.service.impl;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Configuration des notifications, surchargeable dans application.properties
 * (préfixe {@code calma.notifications}).
 */
@Component
@ConfigurationProperties(prefix = "calma.notifications")
@Getter
@Setter
public class NotificationProperties {
    private boolean remindersEnabled = true;
    private boolean inAppEnabled = true;
    private boolean emailEnabled = true;
    private int reminder24hMinutes = 1440;
    private int reminder2hMinutes = 120;
    private int reminder30mMinutes = 30;
    private int retryDelayMinutes = 5;
    private int maxAttempts = 3;
    private String timezone = "Africa/Tunis";
    private String locationLabel = "Calma WorkSpace";
}
