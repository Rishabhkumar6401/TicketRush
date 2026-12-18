-- Tickets: one row per seat. A paid order for 3 passes gives 3 tickets, each with its own QR code.
CREATE TABLE tickets (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id       uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  event_id       uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  ticket_type_id uuid NOT NULL REFERENCES ticket_types(id) ON DELETE CASCADE,
  user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seat_number    integer NOT NULL CHECK (seat_number BETWEEN 1 AND 10),  -- 1..quantity inside the order
  status         text NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'void')),
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, seat_number)   -- issuing twice can never create extra tickets
);

CREATE INDEX tickets_user_idx ON tickets (user_id, created_at DESC);  -- "my tickets"
CREATE INDEX tickets_event_idx ON tickets (event_id);                -- gate check-in (S8)

-- Set when the ticket email was sent, so a retry or the repair job doesn't send it twice.
ALTER TABLE orders ADD COLUMN tickets_emailed_at timestamptz;

-- The repair job looks for orders stuck in refund_pending.
CREATE INDEX orders_refund_pending_idx ON orders (created_at) WHERE status = 'refund_pending';
