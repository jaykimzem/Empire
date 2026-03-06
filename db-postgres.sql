-- ============================================================
-- Her Empire Brunch — PostgreSQL Schema (Vercel / Neon)
-- Run this in your Neon Console or any Postgres client
-- ============================================================

-- Events
CREATE TABLE IF NOT EXISTS events (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    event_date      DATE NOT NULL,
    event_time      TIME DEFAULT '10:00:00',
    venue           VARCHAR(255) NOT NULL,
    city            VARCHAR(100) DEFAULT 'Nairobi',
    price_standard  NUMERIC(10,2) DEFAULT 2500.00,
    price_vip       NUMERIC(10,2) DEFAULT 5000.00,
    price_group     NUMERIC(10,2) DEFAULT 6500.00,
    capacity        INT DEFAULT 200,
    status          VARCHAR(20)  DEFAULT 'active' CHECK (status IN ('active','past','cancelled')),
    image_url       VARCHAR(500),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Registrations
CREATE TABLE IF NOT EXISTS registrations (
    id                  SERIAL PRIMARY KEY,
    event_id            INT REFERENCES events(id) ON DELETE SET NULL,
    full_name           VARCHAR(255) NOT NULL,
    phone               VARCHAR(20)  NOT NULL,
    email               VARCHAR(255) NOT NULL,
    city                VARCHAR(100),
    business_status     VARCHAR(100),
    how_heard           VARCHAR(100),
    ticket_type         VARCHAR(100) DEFAULT 'Standard Ticket',
    amount              NUMERIC(10,2) NOT NULL,
    payment_status      VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending','confirmed','failed','refunded')),
    mpesa_receipt       VARCHAR(50),
    checkout_request_id VARCHAR(100),
    merchant_request_id VARCHAR(100),
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Payments log
CREATE TABLE IF NOT EXISTS payments (
    id                  SERIAL PRIMARY KEY,
    registration_id     INT NOT NULL REFERENCES registrations(id),
    checkout_request_id VARCHAR(100),
    merchant_request_id VARCHAR(100),
    result_code         INT,
    result_desc         VARCHAR(255),
    mpesa_receipt       VARCHAR(50),
    phone               VARCHAR(20),
    amount              NUMERIC(10,2),
    transaction_date    VARCHAR(50),
    raw_callback        TEXT,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Newsletter subscribers
CREATE TABLE IF NOT EXISTS newsletter (
    id          SERIAL PRIMARY KEY,
    email       VARCHAR(255) NOT NULL UNIQUE,
    status      VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active','unsubscribed')),
    source      VARCHAR(50) DEFAULT 'website',
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Contact messages
CREATE TABLE IF NOT EXISTS contact_messages (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    email       VARCHAR(255) NOT NULL,
    phone       VARCHAR(20),
    subject     VARCHAR(255),
    message     TEXT NOT NULL,
    status      VARCHAR(20) DEFAULT 'new' CHECK (status IN ('new','read','replied')),
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Seed Events ────────────────────────────────────────────────────────────
INSERT INTO events (name, description, event_date, event_time, venue, city, price_standard, price_vip, price_group)
VALUES
  ('Spring Edition — Nairobi',
   'Our biggest Nairobi edition yet, focused on Import/Export strategies for 2026.',
   '2026-04-26', '10:00', 'Trademark Hotel, Westlands', 'Nairobi', 2500, 5000, 6500),
  ('Coastal Edition — Mombasa',
   'Her Empire Brunch comes to the Coast! Special focus on tourism entrepreneurship.',
   '2026-06-14', '10:00', 'English Point Marina, Nyali', 'Mombasa', 2500, 5000, 6500),
  ('VIP Mastermind Brunch',
   'An exclusive, intimate mastermind for 50 business owners only.',
   '2026-08-09', '10:00', 'Villa Rosa Kempinski, City Centre', 'Nairobi', 7500, 7500, 7500)
ON CONFLICT DO NOTHING;
