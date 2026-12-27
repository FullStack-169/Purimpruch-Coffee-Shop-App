-- 004_create_order_items_and_queue.sql
-- DTI 201 Ch. 9: Queue tickets and audit trail for order status changes

CREATE TABLE IF NOT EXISTS queue_tickets (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id INTEGER NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  ticket_number VARCHAR(16) NOT NULL,
  queue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  position INTEGER NOT NULL CHECK (position >= 1),
  estimated_wait_minutes INTEGER NOT NULL CHECK (estimated_wait_minutes >= 0),
  called_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (queue_date, ticket_number)
);

CREATE TABLE IF NOT EXISTS order_status_events (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status VARCHAR(20),
  to_status VARCHAR(20) NOT NULL
    CHECK (to_status IN ('queued', 'preparing', 'ready', 'completed', 'cancelled')),
  changed_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS order_status_events_order_id_idx
  ON order_status_events (order_id, changed_at DESC);
