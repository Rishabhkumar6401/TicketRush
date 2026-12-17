-- Payments (Razorpay), webhooks and idempotency keys.

-- New statuses:
--   refund_pending: we decided to refund and are calling Razorpay
--   refunded:       Razorpay accepted the refund
ALTER TABLE orders DROP CONSTRAINT orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('held', 'paid', 'expired', 'cancelled', 'refund_pending', 'refunded'));

ALTER TABLE orders
  ADD COLUMN razorpay_order_id   text UNIQUE,  -- one Razorpay order per our order
  ADD COLUMN razorpay_payment_id text UNIQUE,  -- one payment can never pay for two orders
  ADD COLUMN razorpay_refund_id  text,
  ADD COLUMN paid_at             timestamptz,
  ADD COLUMN refunded_at         timestamptz;

-- Every webhook we've handled. Razorpay may send the same event more than once;
-- the PRIMARY KEY lets us notice and skip the repeats.
CREATE TABLE webhook_events (
  id          text PRIMARY KEY,   -- Razorpay's x-razorpay-event-id
  event_type  text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);

-- Idempotency-Key header: the same request sent twice (retry, double click)
-- gets the first answer back instead of running again.
CREATE TABLE idempotency_keys (
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key          text NOT NULL,
  request_hash text NOT NULL,   -- the same key with a different body is an error
  status_code  integer,         -- NULL while the first request is still running
  response     jsonb,
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);

CREATE INDEX idempotency_keys_created_idx ON idempotency_keys (created_at);
