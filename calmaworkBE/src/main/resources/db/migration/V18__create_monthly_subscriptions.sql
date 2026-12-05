CREATE TABLE subscription_plans (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(1000) NOT NULL,
    monthly_price DECIMAL(10,3) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'TND',
    included_hours DECIMAL(6,2) NULL,
    discount_percentage DECIMAL(5,2) NOT NULL DEFAULT 0,
    allowed_room_types VARCHAR(255) NOT NULL,
    max_reservations INT NULL,
    terms TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT ck_subscription_plans_price CHECK (monthly_price >= 0),
    CONSTRAINT ck_subscription_plans_discount CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
    CONSTRAINT ck_subscription_plans_hours CHECK (included_hours IS NULL OR included_hours >= 0),
    CONSTRAINT ck_subscription_plans_reservations CHECK (max_reservations IS NULL OR max_reservations > 0),
    CONSTRAINT uk_subscription_plans_name UNIQUE (name)
);

CREATE TABLE user_subscriptions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    plan_id BIGINT NOT NULL,
    plan_name_snapshot VARCHAR(100) NOT NULL,
    monthly_price_snapshot DECIMAL(10,3) NOT NULL,
    currency_snapshot VARCHAR(3) NOT NULL,
    included_hours_snapshot DECIMAL(6,2) NULL,
    discount_percentage_snapshot DECIMAL(5,2) NOT NULL,
    allowed_room_types_snapshot VARCHAR(255) NOT NULL,
    max_reservations_snapshot INT NULL,
    terms_snapshot TEXT NOT NULL,
    status VARCHAR(30) NOT NULL,
    start_date DATETIME(6) NULL,
    current_period_start DATETIME(6) NULL,
    current_period_end DATETIME(6) NULL,
    cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
    last_reminder_sent_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    INDEX ix_user_subscriptions_user_status (user_id, status),
    INDEX ix_user_subscriptions_period_end (status, current_period_end),
    CONSTRAINT fk_user_subscriptions_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_user_subscriptions_plan FOREIGN KEY (plan_id) REFERENCES subscription_plans (id)
);

CREATE TABLE subscription_payments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    subscription_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    agent_id BIGINT NULL,
    amount DECIMAL(10,3) NOT NULL,
    currency VARCHAR(3) NOT NULL,
    payment_reference VARCHAR(64) NOT NULL,
    payment_status VARCHAR(20) NOT NULL,
    payment_method VARCHAR(10) NULL,
    payment_date DATETIME(6) NULL,
    period_start DATETIME(6) NULL,
    period_end DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_subscription_payments_reference UNIQUE (payment_reference),
    INDEX ix_subscription_payments_status (payment_status, created_at),
    INDEX ix_subscription_payments_user (user_id, created_at),
    CONSTRAINT fk_subscription_payments_subscription FOREIGN KEY (subscription_id) REFERENCES user_subscriptions (id),
    CONSTRAINT fk_subscription_payments_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_subscription_payments_agent FOREIGN KEY (agent_id) REFERENCES users (id)
);

ALTER TABLE reservations ADD COLUMN subscription_id BIGINT NULL;
ALTER TABLE reservations ADD COLUMN montant_avant_reduction DECIMAL(10,3) NULL;
ALTER TABLE reservations ADD COLUMN montant_reduction DECIMAL(10,3) NOT NULL DEFAULT 0;
ALTER TABLE reservations ADD COLUMN heures_incluses_appliquees DECIMAL(6,2) NOT NULL DEFAULT 0;
ALTER TABLE reservations
    ADD CONSTRAINT fk_reservations_subscription FOREIGN KEY (subscription_id) REFERENCES user_subscriptions (id);
