-- 001: accounts, organizations, events, ticket types.
-- Booking tables (orders, tickets, holds) come in step 8.

CREATE EXTENSION IF NOT EXISTS citext;   -- case-insensitive text: A@x.com = a@x.com

-- People who log in (organizers, staff, buyers).
CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         citext NOT NULL UNIQUE,
  password_hash text   NOT NULL,
  name          text   NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- A college, fest team, meetup group or venue. Every event belongs to one.
CREATE TABLE organizations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text   NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  slug       citext NOT NULL UNIQUE,            -- used in URLs: /o/akgec-fest
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Who belongs to which organization, and what they may do there.
CREATE TABLE org_members (
  org_id     uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users(id)         ON DELETE CASCADE,
  role       text NOT NULL CHECK (role IN ('owner', 'staff', 'scanner')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, user_id)                  -- a user joins an org once
);
CREATE INDEX org_members_user_idx ON org_members (user_id);  -- "which orgs am I in?"

CREATE TABLE events (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id      uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title       text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  slug        citext NOT NULL,
  description text NOT NULL DEFAULT '',
  venue       text NOT NULL DEFAULT '',
  starts_at   timestamptz NOT NULL,
  ends_at     timestamptz NOT NULL,
  status      text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'cancelled')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (org_id, slug),                         -- slug unique inside one org
  CHECK (ends_at > starts_at)
);
CREATE INDEX events_org_idx ON events (org_id);

-- "Early bird ₹199, 100 seats", "Team pass ₹999, 20 seats".
CREATE TABLE ticket_types (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id       uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name           text NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  price_paise    integer NOT NULL CHECK (price_paise >= 0),   -- money as integer paise, never float
  capacity       integer NOT NULL CHECK (capacity > 0),
  sales_start_at timestamptz,
  sales_end_at   timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  CHECK (sales_end_at IS NULL OR sales_start_at IS NULL OR sales_end_at > sales_start_at)
);
CREATE INDEX ticket_types_event_idx ON ticket_types (event_id);
