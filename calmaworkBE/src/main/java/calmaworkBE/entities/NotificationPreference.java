package calmaworkBE.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "notification_preferences", uniqueConstraints =
        @UniqueConstraint(name = "uk_notification_preferences_user", columnNames = "user_id"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationPreference {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "confirmation_in_app", nullable = false)
    @Builder.Default private boolean confirmationInApp = true;
    @Column(name = "confirmation_email", nullable = false)
    @Builder.Default private boolean confirmationEmail = true;
    @Column(name = "reminder_in_app", nullable = false)
    @Builder.Default private boolean reminderInApp = true;
    @Column(name = "reminder_email", nullable = false)
    @Builder.Default private boolean reminderEmail = true;
    @Column(name = "reminder_24h", nullable = false)
    @Builder.Default private boolean reminder24h = true;
    @Column(name = "reminder_2h", nullable = false)
    @Builder.Default private boolean reminder2h = true;
    @Column(name = "reminder_30m", nullable = false)
    @Builder.Default private boolean reminder30m = true;
    @Column(name = "push_enabled", nullable = false)
    @Builder.Default private boolean pushEnabled = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
