-- Booking: an order holds seats for a few minutes until it is paid (payments come in S6).

-- How many seats are taken (held + paid). The CHECK is the last safety net:
-- even buggy code can never push this above capacity.
ALTER TABLE ticket_types ADD COLUMN reserved integer NOT NULL DEFAULT 0;
ALTER TABLE ticket_types ADD CONSTRAINT ticket_types_reserved_range
  CHECK (reserved >= 0 AND reserved <= capacity);

CREATE TABLE orders (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id        uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  ticket_type_id  uuid NOT NULL REFERENCES ticket_types(id) ON DELETE CASCADE,
  quantity        integer NOT NULL CHECK (quantity BETWEEN 1 AND 10),
  amount_paise    integer NOT NULL CHECK (amount_paise >= 0),
  status          text NOT NULL DEFAULT 'held'
                  CHECK (status IN ('held', 'paid', 'expired', 'cancelled')),
  hold_expires_at timestamptz NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX orders_user_idx ON orders (user_id, created_at DESC);  -- "my orders"
CREATE INDEX orders_ticket_type_idx ON orders (ticket_type_id);

-- The expiry job only looks at held orders, so the index only covers those rows.
CREATE INDEX orders_held_expiry_idx ON orders (hold_expires_at) WHERE status = 'held';
