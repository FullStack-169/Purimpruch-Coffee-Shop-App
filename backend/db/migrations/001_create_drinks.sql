-- 001_create_drinks.sql
-- DTI 201 Ch. 9: Drink catalog table with strict constraints

CREATE TABLE IF NOT EXISTS drinks (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sku VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  name_th VARCHAR(120) NOT NULL,
  category VARCHAR(40) NOT NULL CHECK (category IN ('coffee', 'tea', 'cocoa', 'bakery')),
  price INTEGER NOT NULL CHECK (price >= 0 AND price <= 5000),
  description TEXT NOT NULL DEFAULT '',
  available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS drinks_category_available_idx
  ON drinks (category, available);
