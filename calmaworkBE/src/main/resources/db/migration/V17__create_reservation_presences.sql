-- US S4 : une seule presence validee par reservation.
CREATE TABLE reservation_presences (
    id              BIGINT       NOT NULL AUTO_INCREMENT,
    reservation_id  BIGINT       NOT NULL,
    user_id         BIGINT       NOT NULL,
    check_in_time   DATETIME(6)  NOT NULL,
    checked_by      BIGINT       NOT NULL,
    status          VARCHAR(20)  NOT NULL DEFAULT 'PRESENT',
    created_at      DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_reservation_presences_reservation UNIQUE (reservation_id),
    CONSTRAINT fk_reservation_presences_reservation FOREIGN KEY (reservation_id) REFERENCES reservations (id),
    CONSTRAINT fk_reservation_presences_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_reservation_presences_agent FOREIGN KEY (checked_by) REFERENCES users (id)
);

CREATE INDEX idx_reservation_presences_check_in_time ON reservation_presences (check_in_time);
