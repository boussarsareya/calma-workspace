CREATE TABLE notification_preferences (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    confirmation_in_app BOOLEAN NOT NULL DEFAULT TRUE,
    confirmation_email BOOLEAN NOT NULL DEFAULT TRUE,
    reminder_in_app BOOLEAN NOT NULL DEFAULT TRUE,
    reminder_email BOOLEAN NOT NULL DEFAULT TRUE,
    reminder_24h BOOLEAN NOT NULL DEFAULT TRUE,
    reminder_2h BOOLEAN NOT NULL DEFAULT TRUE,
    reminder_30m BOOLEAN NOT NULL DEFAULT TRUE,
    push_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_notification_preferences_user UNIQUE (user_id),
    CONSTRAINT fk_notification_preferences_user FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE TABLE notification_settings (
    id BIGINT NOT NULL,
    reminders_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    in_app_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    email_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    reminder_24h_minutes INT NOT NULL DEFAULT 1440,
    reminder_2h_minutes INT NOT NULL DEFAULT 120,
    reminder_30m_minutes INT NOT NULL DEFAULT 30,
    retry_delay_minutes INT NOT NULL DEFAULT 5,
    max_attempts INT NOT NULL DEFAULT 3,
    timezone VARCHAR(60) NOT NULL DEFAULT 'Africa/Tunis',
    location_label VARCHAR(200) NOT NULL DEFAULT 'Calma WorkSpace',
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (id)
);

INSERT INTO notification_settings (id, updated_at) VALUES (1, CURRENT_TIMESTAMP);

CREATE TABLE notifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    reservation_id BIGINT NULL,
    title VARCHAR(180) NOT NULL,
    message VARCHAR(2000) NOT NULL,
    notification_type VARCHAR(40) NOT NULL,
    channel VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    scheduled_at DATETIME NOT NULL,
    sent_at DATETIME NULL,
    retry_count INT NOT NULL DEFAULT 0,
    error_message VARCHAR(1000) NULL,
    delivery_key VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_notifications_delivery_key UNIQUE (delivery_key),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_notifications_reservation FOREIGN KEY (reservation_id) REFERENCES reservations (id)
);

CREATE INDEX idx_notifications_due ON notifications (status, scheduled_at);
CREATE INDEX idx_notifications_user_inbox ON notifications (user_id, channel, created_at);
CREATE INDEX idx_notifications_reservation ON notifications (reservation_id, notification_type, status);
