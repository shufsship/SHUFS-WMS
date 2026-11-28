-- Idempotent schema for the WMS. Safe to run on every start.
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin','manager','staff')),
  active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS warehouses (
  id         SERIAL PRIMARY KEY,
  code       TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL,
  address    TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS locations (
  id           SERIAL PRIMARY KEY,
  warehouse_id INT NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  code         TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  UNIQUE (warehouse_id, code)
);

CREATE TABLE IF NOT EXISTS products (
  id            SERIAL PRIMARY KEY,
  sku           TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  unit          TEXT NOT NULL DEFAULT 'pcs',
  unit_cost     NUMERIC(12,2) NOT NULL DEFAULT 0,
  reorder_level INT NOT NULL DEFAULT 0,
  barcode       TEXT NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stock (
  product_id  INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  location_id INT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  qty         INT NOT NULL DEFAULT 0 CHECK (qty >= 0),
  PRIMARY KEY (product_id, location_id)
);

CREATE TABLE IF NOT EXISTS receipts (
  id           SERIAL PRIMARY KEY,
  ref          TEXT NOT NULL UNIQUE,
  supplier     TEXT NOT NULL DEFAULT '',
  warehouse_id INT NOT NULL REFERENCES warehouses(id),
  status       TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','received','cancelled')),
  notes        TEXT NOT NULL DEFAULT '',
  created_by   INT REFERENCES users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  received_at  TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS receipt_lines (
  id          SERIAL PRIMARY KEY,
  receipt_id  INT NOT NULL REFERENCES receipts(id) ON DELETE CASCADE,
  product_id  INT NOT NULL REFERENCES products(id),
  location_id INT NOT NULL REFERENCES locations(id),
  qty         INT NOT NULL CHECK (qty > 0)
);

CREATE TABLE IF NOT EXISTS orders (
  id           SERIAL PRIMARY KEY,
  ref          TEXT NOT NULL UNIQUE,
  customer     TEXT NOT NULL DEFAULT '',
  warehouse_id INT NOT NULL REFERENCES warehouses(id),
  status       TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','shipped','cancelled')),
  notes        TEXT NOT NULL DEFAULT '',
  created_by   INT REFERENCES users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  shipped_at   TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS order_lines (
  id         SERIAL PRIMARY KEY,
  order_id   INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INT NOT NULL REFERENCES products(id),
  qty        INT NOT NULL CHECK (qty > 0)
);

CREATE TABLE IF NOT EXISTS movements (
  id               SERIAL PRIMARY KEY,
  type             TEXT NOT NULL CHECK (type IN ('receive','ship','transfer','adjust')),
  product_id       INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  from_location_id INT REFERENCES locations(id) ON DELETE SET NULL,
  to_location_id   INT REFERENCES locations(id) ON DELETE SET NULL,
  qty              INT NOT NULL,
  reference        TEXT NOT NULL DEFAULT '',
  user_id          INT REFERENCES users(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS movements_created_idx ON movements (created_at DESC);
CREATE INDEX IF NOT EXISTS movements_product_idx ON movements (product_id);
