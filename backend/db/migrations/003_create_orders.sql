-- 003_create_orders.sql
-- DTI 201 Ch. 9: Orders table with idempotency key and status check

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_code VARCHAR(24) NOT NULL UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  drink_id INTEGER NOT NULL REFERENCES drinks(id) ON DELETE RESTRICT,
  customer_name VARCHAR(80) NOT NULL,
  sweetness INTEGER NOT NULL CHECK (sweetness >= 0 AND sweetness <= 100),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1 AND quantity <= 20),
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  discount_percent INTEGER NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
  total_price INTEGER NOT NULL CHECK (total_price >= 0),
  note VARCHAR(250) NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'preparing', 'ready', 'completed', 'cancelled')),
  idempotency_key VARCHAR(128) UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS orders_drink_created_idx
  ON orders (drink_id, created_at DESC);

CREATE INDEX IF NOT EXISTS orders_status_created_idx
  ON orders (status, created_at ASC);
