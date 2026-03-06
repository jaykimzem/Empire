-- ============================================================
-- HER EMPIRE BRUNCH - MySQL Database Schema
-- Run in phpMyAdmin after creating database: empire_brunch
-- ============================================================

CREATE DATABASE IF NOT EXISTS empire_brunch
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE empire_brunch;

-- Events
CREATE TABLE IF NOT EXISTS events (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    event_date      DATE NOT NULL,
    event_time      TIME DEFAULT '10:00:00',
    venue           VARCHAR(255) NOT NULL,
    city            VARCHAR(100) DEFAULT 'Nairobi',
    price_standard  DECIMAL(10,2) DEFAULT 2500.00,
    price_vip       DECIMAL(10,2) DEFAULT 5000.00,
    price_group     DECIMAL(10,2) DEFAULT 6500.00,
    capacity        INT DEFAULT 200,
    status          ENUM('active','past','cancelled') DEFAULT 'active',
    image_url       VARCHAR(500),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Registrations
CREATE TABLE IF NOT EXISTS registrations (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    event_id            INT,
    full_name           VARCHAR(255) NOT NULL,
    phone               VARCHAR(20)  NOT NULL,
    email               VARCHAR(255) NOT NULL,
    city                VARCHAR(100),
    business_status     VARCHAR(100),
    how_heard           VARCHAR(100),
    ticket_type         VARCHAR(100) DEFAULT 'Standard Ticket',
    amount              DECIMAL(10,2) NOT NULL,
    payment_status      ENUM('pending','confirmed','failed','refunded') DEFAULT 'pending',
    mpesa_receipt       VARCHAR(50),
    checkout_request_id VARCHAR(100),
    merchant_request_id VARCHAR(100),
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Payments log
CREATE TABLE IF NOT EXISTS payments (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    registration_id     INT NOT NULL,
    checkout_request_id VARCHAR(100),
    merchant_request_id VARCHAR(100),
    result_code         INT,
    result_desc         VARCHAR(255),
    mpesa_receipt       VARCHAR(50),
    phone               VARCHAR(20),
    amount              DECIMAL(10,2),
    transaction_date    VARCHAR(50),
    raw_callback        TEXT,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (registration_id) REFERENCES registrations(id)
) ENGINE=InnoDB;

-- Newsletter subscribers
CREATE TABLE IF NOT EXISTS newsletter (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    email       VARCHAR(255) NOT NULL UNIQUE,
    status      ENUM('active','unsubscribed') DEFAULT 'active',
    source      VARCHAR(50)  DEFAULT 'website',
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Contact messages
CREATE TABLE IF NOT EXISTS contact_messages (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    email       VARCHAR(255) NOT NULL,
    phone       VARCHAR(20),
    subject     VARCHAR(255),
    message     TEXT NOT NULL,
    status      ENUM('new','read','replied') DEFAULT 'new',
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ─── Seed Events ─────────────────────────────────────────────────────────────
INSERT INTO events (name, description, event_date, event_time, venue, city, price_standard, price_vip, price_group, status) VALUES
('Spring Edition — Nairobi', 'Our biggest Nairobi edition yet, focused on Import/Export strategies for 2026. Expert panels, sourcing workshops, and premium networking.', '2026-04-26', '10:00:00', 'Trademark Hotel, Westlands', 'Nairobi', 2500.00, 5000.00, 6500.00, 'active'),
('Coastal Edition — Mombasa', 'Her Empire Brunch comes to the Coast! Special focus on tourism entrepreneurship and coastal trade routes.', '2026-06-14', '10:00:00', 'English Point Marina, Nyali', 'Mombasa', 2500.00, 5000.00, 6500.00, 'active'),
('VIP Mastermind Brunch', 'An exclusive, intimate mastermind for 50 business owners only. Deep-dive sessions and 1-on-1 mentorship.', '2026-08-09', '10:00:00', 'Villa Rosa Kempinski, City Centre', 'Nairobi', 7500.00, 7500.00, 7500.00, 'active');
