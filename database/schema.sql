-- ============================================================================
-- Fuel Station ERP — PostgreSQL Schema
-- Normalized schema covering Admin / Manager / Operator workflows.
-- Run with: psql -U <user> -d <db> -f schema.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto; -- for gen_random_uuid()

-- ----------------------------------------------------------------------------
-- ENUM TYPES
-- ----------------------------------------------------------------------------
CREATE TYPE user_role        AS ENUM ('admin', 'manager', 'operator');
CREATE TYPE user_status      AS ENUM ('active', 'inactive');
CREATE TYPE fuel_type        AS ENUM ('petrol', 'diesel');
CREATE TYPE nozzle_status    AS ENUM ('running', 'stopped', 'maintenance');
CREATE TYPE shift_status     AS ENUM ('upcoming', 'current', 'completed');
CREATE TYPE entry_status     AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE credit_tx_type   AS ENUM ('credit', 'payment');
CREATE TYPE inventory_category AS ENUM ('oil', 'lubricant', 'coolant', 'grease', 'accessory');
CREATE TYPE inventory_tx_type AS ENUM ('purchase', 'sale');
CREATE TYPE notification_type AS ENUM ('approval', 'rejection', 'shift_start', 'shift_end', 'low_stock', 'inventory_alert', 'credit_alert', 'general');

-- ----------------------------------------------------------------------------
-- USERS & EMPLOYEES
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    login_id        VARCHAR(50) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    role            user_role NOT NULL,
    name            VARCHAR(150) NOT NULL,
    phone           VARCHAR(20),
    email           VARCHAR(150),
    photo_url       VARCHAR(500),
    status          user_status NOT NULL DEFAULT 'active',
    default_shift_id UUID, -- FK added below after shifts table exists. Standing shift assignment (operators): set once, applies every day.
    can_change_fuel_rate BOOLEAN NOT NULL DEFAULT false, -- per-operator override, independent of company_settings.allow_manager_rate_change
    created_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE employee_details (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    address         TEXT,
    date_of_joining DATE,
    monthly_salary  NUMERIC(12,2) DEFAULT 0,
    documents       JSONB DEFAULT '[]', -- [{name, url}]
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE salaries (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    month           SMALLINT NOT NULL,
    year            SMALLINT NOT NULL,
    basic           NUMERIC(12,2) NOT NULL DEFAULT 0,
    allowances      NUMERIC(12,2) NOT NULL DEFAULT 0,
    deductions      NUMERIC(12,2) NOT NULL DEFAULT 0,
    net_salary      NUMERIC(12,2) GENERATED ALWAYS AS (basic + allowances - deductions) STORED,
    paid            BOOLEAN NOT NULL DEFAULT false,
    paid_on         DATE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (employee_id, month, year)
);

-- ----------------------------------------------------------------------------
-- SHIFTS & ATTENDANCE
-- ----------------------------------------------------------------------------
CREATE TABLE shifts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(50) NOT NULL, -- Shift 1, Shift 2, Shift 3
    start_time      TIME NOT NULL,
    end_time        TIME NOT NULL,
    sequence        SMALLINT NOT NULL DEFAULT 1, -- ordering within a day, for opening-meter chaining
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE users
    ADD CONSTRAINT fk_users_default_shift FOREIGN KEY (default_shift_id) REFERENCES shifts(id) ON DELETE SET NULL;

CREATE TABLE attendance (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    shift_id        UUID REFERENCES shifts(id) ON DELETE SET NULL,
    date            DATE NOT NULL,
    login_time      TIMESTAMPTZ,
    logout_time     TIMESTAMPTZ,
    working_hours   NUMERIC(5,2),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (employee_id, date, shift_id)
);

-- ----------------------------------------------------------------------------
-- TANKS, RATES, NOZZLES
-- ----------------------------------------------------------------------------
CREATE TABLE tanks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(100) NOT NULL,
    fuel_type       fuel_type NOT NULL,
    capacity        NUMERIC(12,2) NOT NULL,
    current_stock   NUMERIC(12,2) NOT NULL DEFAULT 0,
    low_stock_threshold NUMERIC(12,2) NOT NULL DEFAULT 1000,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tank_purchases (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tank_id         UUID NOT NULL REFERENCES tanks(id) ON DELETE CASCADE,
    quantity        NUMERIC(12,2) NOT NULL,
    rate            NUMERIC(10,2) NOT NULL,
    amount          NUMERIC(14,2) GENERATED ALWAYS AS (quantity * rate) STORED,
    supplier        VARCHAR(150),
    invoice_no      VARCHAR(100),
    purchase_date   DATE NOT NULL DEFAULT CURRENT_DATE,
    created_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE fuel_rates (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fuel_type       fuel_type NOT NULL,
    rate            NUMERIC(10,2) NOT NULL,
    effective_from  TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_fuel_rates_type_date ON fuel_rates (fuel_type, effective_from DESC);

CREATE TABLE nozzles (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nozzle_number       VARCHAR(20) NOT NULL UNIQUE,
    fuel_type           fuel_type NOT NULL,
    tank_id             UUID NOT NULL REFERENCES tanks(id),
    assigned_operator_id UUID REFERENCES users(id) ON DELETE SET NULL,
    status              nozzle_status NOT NULL DEFAULT 'running',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- CUSTOMERS & CREDIT (Udhaar Khata)
-- ----------------------------------------------------------------------------
CREATE TABLE customers (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_code       VARCHAR(30) UNIQUE NOT NULL,
    name                VARCHAR(150) NOT NULL,
    mobile              VARCHAR(20) NOT NULL,
    vehicle_number      VARCHAR(30),
    address             TEXT,
    credit_limit        NUMERIC(12,2) NOT NULL DEFAULT 0,
    outstanding_balance NUMERIC(12,2) NOT NULL DEFAULT 0,
    status              user_status NOT NULL DEFAULT 'active',
    created_by          UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_customers_mobile ON customers (mobile);
CREATE INDEX idx_customers_vehicle ON customers (vehicle_number);

CREATE TABLE credit_transactions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id     UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    daily_entry_id  UUID, -- nullable link to the daily_entries row that generated this credit
    type            credit_tx_type NOT NULL,
    amount          NUMERIC(12,2) NOT NULL,
    liters          NUMERIC(10,2), -- fuel credit given in liters, if applicable (Quick Credit Entry)
    fuel_type       fuel_type,
    vehicle_number  VARCHAR(30),
    balance_after   NUMERIC(12,2) NOT NULL,
    receipt_no      VARCHAR(30) UNIQUE,
    remarks         TEXT,
    operator_id     UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_credit_tx_customer ON credit_transactions (customer_id, created_at DESC);
CREATE INDEX idx_credit_tx_operator_date ON credit_transactions (operator_id, created_at);

-- ----------------------------------------------------------------------------
-- DAILY ENTRIES (shift sales sheet, per nozzle)
-- ----------------------------------------------------------------------------
CREATE TABLE daily_entries (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_date      DATE NOT NULL,
    shift_id        UUID NOT NULL REFERENCES shifts(id),
    nozzle_id       UUID NOT NULL REFERENCES nozzles(id),
    operator_id     UUID NOT NULL REFERENCES users(id),

    opening_meter   NUMERIC(12,2) NOT NULL,
    closing_meter   NUMERIC(12,2) NOT NULL,
    testing_liters  NUMERIC(10,2) NOT NULL DEFAULT 0,
    fuel_rate       NUMERIC(10,2) NOT NULL,

    sales_liters    NUMERIC(12,2) GENERATED ALWAYS AS (closing_meter - opening_meter - testing_liters) STORED,
    sales_value     NUMERIC(14,2) NOT NULL, -- sales_liters * fuel_rate, computed in service layer (kept writable for rounding control)
    inventory_value NUMERIC(14,2) NOT NULL DEFAULT 0, -- value of oil/lube/etc. sold during this shift entry, from inventory_transactions
    expense_amount  NUMERIC(12,2) NOT NULL DEFAULT 0, -- sum of shift_expenses for this entry (cleaning, tea, maintenance, etc.)

    upi_amount      NUMERIC(12,2) NOT NULL DEFAULT 0,
    credit_amount   NUMERIC(12,2) NOT NULL DEFAULT 0,
    cash_amount     NUMERIC(12,2) NOT NULL DEFAULT 0, -- expected cash = sales_value + inventory_value - upi - credit - expenses

    received_cash   NUMERIC(12,2) NOT NULL DEFAULT 0, -- from denomination total
    difference      NUMERIC(12,2) NOT NULL DEFAULT 0, -- received_cash - cash_amount

    status          entry_status NOT NULL DEFAULT 'pending',
    remarks         TEXT,
    rejection_reason TEXT,
    approved_by     UUID REFERENCES users(id),
    approved_at     TIMESTAMPTZ,

    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT uq_daily_entry UNIQUE (entry_date, shift_id, nozzle_id)
);
CREATE INDEX idx_daily_entries_date ON daily_entries (entry_date);
CREATE INDEX idx_daily_entries_operator ON daily_entries (operator_id);
CREATE INDEX idx_daily_entries_nozzle ON daily_entries (nozzle_id);
CREATE INDEX idx_daily_entries_status ON daily_entries (status);

ALTER TABLE credit_transactions
    ADD CONSTRAINT fk_credit_tx_daily_entry FOREIGN KEY (daily_entry_id) REFERENCES daily_entries(id) ON DELETE SET NULL;

CREATE TABLE cash_denominations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    daily_entry_id  UUID NOT NULL UNIQUE REFERENCES daily_entries(id) ON DELETE CASCADE,
    note_500        INTEGER NOT NULL DEFAULT 0,
    note_200        INTEGER NOT NULL DEFAULT 0,
    note_100        INTEGER NOT NULL DEFAULT 0,
    note_50         INTEGER NOT NULL DEFAULT 0,
    note_20         INTEGER NOT NULL DEFAULT 0,
    note_10         INTEGER NOT NULL DEFAULT 0,
    note_5          INTEGER NOT NULL DEFAULT 0,
    note_2          INTEGER NOT NULL DEFAULT 0,
    note_1          INTEGER NOT NULL DEFAULT 0,
    total           NUMERIC(12,2) NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE upi_transactions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    daily_entry_id  UUID NOT NULL REFERENCES daily_entries(id) ON DELETE CASCADE,
    amount          NUMERIC(12,2) NOT NULL,
    note            VARCHAR(100),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Cash expenses incurred during a shift (cleaning, tea, maintenance, misc.) — deducted from Expected Cash.
CREATE TABLE shift_expenses (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    daily_entry_id  UUID NOT NULL REFERENCES daily_entries(id) ON DELETE CASCADE,
    operator_id     UUID NOT NULL REFERENCES users(id),
    amount          NUMERIC(12,2) NOT NULL,
    description     TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_shift_expenses_entry ON shift_expenses (daily_entry_id);
CREATE INDEX idx_shift_expenses_operator_date ON shift_expenses (operator_id, created_at);

-- ----------------------------------------------------------------------------
-- INVENTORY (Oil, Lubricants, Coolant, Grease, Accessories)
-- ----------------------------------------------------------------------------
CREATE TABLE inventory_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(150) NOT NULL,
    category        inventory_category NOT NULL,
    unit            VARCHAR(20) NOT NULL DEFAULT 'pcs',
    purchase_rate   NUMERIC(10,2) NOT NULL DEFAULT 0,
    sale_rate       NUMERIC(10,2) NOT NULL DEFAULT 0,
    stock_qty       NUMERIC(12,2) NOT NULL DEFAULT 0,
    low_stock_threshold NUMERIC(12,2) NOT NULL DEFAULT 5,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE inventory_transactions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id         UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    type            inventory_tx_type NOT NULL,
    quantity        NUMERIC(12,2) NOT NULL,
    rate            NUMERIC(10,2) NOT NULL,
    amount          NUMERIC(14,2) GENERATED ALWAYS AS (quantity * rate) STORED,
    daily_entry_id  UUID REFERENCES daily_entries(id) ON DELETE SET NULL,
    created_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_inventory_tx_item ON inventory_transactions (item_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- SYSTEM LOGS (audit trail) & NOTIFICATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE system_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    action          VARCHAR(50) NOT NULL, -- login, logout, create, update, delete, approve, reject, export, settings_update
    module          VARCHAR(50) NOT NULL,
    description     TEXT,
    ip_address      VARCHAR(45),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_system_logs_created ON system_logs (created_at DESC);
CREATE INDEX idx_system_logs_user ON system_logs (user_id);
CREATE INDEX idx_system_logs_module ON system_logs (module);

CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id) ON DELETE CASCADE, -- NULL = broadcast to role below
    role            user_role, -- if set and user_id null, targets all users of this role
    type            notification_type NOT NULL,
    title           VARCHAR(150) NOT NULL,
    message         TEXT,
    is_read         BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_notifications_user ON notifications (user_id, is_read);

-- ----------------------------------------------------------------------------
-- COMPANY SETTINGS (single row)
-- ----------------------------------------------------------------------------
CREATE TABLE company_settings (
    id              SMALLINT PRIMARY KEY DEFAULT 1,
    pump_name       VARCHAR(150) NOT NULL DEFAULT 'Fuel Station ERP',
    gst_number      VARCHAR(20),
    logo_url        VARCHAR(500),
    address         TEXT,
    receipt_footer  TEXT,
    whatsapp_number VARCHAR(20),
    printer_config  JSONB DEFAULT '{}',
    allow_manager_rate_change BOOLEAN NOT NULL DEFAULT false, -- permission gate: can managers change fuel rates?
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT single_row CHECK (id = 1)
);

-- ----------------------------------------------------------------------------
-- updated_at auto-touch trigger (applied to tables with updated_at)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['users','employee_details','shifts','tanks','nozzles','customers','daily_entries','inventory_items','shift_expenses']
    LOOP
        EXECUTE format('CREATE TRIGGER trg_touch_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION touch_updated_at();', t);
    END LOOP;
END $$;
