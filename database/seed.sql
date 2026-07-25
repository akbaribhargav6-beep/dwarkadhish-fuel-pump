-- ============================================================================
-- Fuel Station ERP — Seed Data
-- Passwords below are bcrypt hashes (10 rounds) of the plaintext shown in the
-- comment next to each row. Run AFTER schema.sql.
-- ============================================================================

-- Company settings (single row)
INSERT INTO company_settings (id, pump_name, gst_number, address, receipt_footer, whatsapp_number)
VALUES (1, 'Apas Fuel Station', '27ABCDE1234F1Z5', '123 Highway Road, Pune, Maharashtra',
        'Thank you for visiting! Drive safe.', '919999999999')
ON CONFLICT (id) DO NOTHING;

-- Users
-- admin   / Admin@123
-- manager / Manager@123
-- op1     / Operator@123
-- op2     / Operator@123
INSERT INTO users (id, login_id, password_hash, role, name, phone, email, status) VALUES
('11111111-1111-1111-1111-111111111111', 'admin',   '$2b$10$orYZZv8iloq9/qsR76d.zOMmB6yt21/QlD7OTeSXu2tz7LHN9c4F2', 'admin',    'System Admin',  '9000000001', 'admin@apas.local',   'active'),
('22222222-2222-2222-2222-222222222222', 'manager', '$2b$10$orYZZv8iloq9/qsR76d.zOHah/OdHo2nV0KTxVj1oCJatFppLURSW', 'manager',  'Ramesh Manager','9000000002', 'manager@apas.local', 'active'),
('33333333-3333-3333-3333-333333333333', 'op1',     '$2b$10$orYZZv8iloq9/qsR76d.zOlHx1xAcrhjmyv4aC8jjO3aI8Ehh6y0S', 'operator', 'Suresh Operator','9000000003','op1@apas.local',     'active'),
('44444444-4444-4444-4444-444444444444', 'op2',     '$2b$10$orYZZv8iloq9/qsR76d.zOlHx1xAcrhjmyv4aC8jjO3aI8Ehh6y0S', 'operator', 'Mahesh Operator','9000000004','op2@apas.local',     'active');

INSERT INTO employee_details (user_id, address, date_of_joining, monthly_salary) VALUES
('22222222-2222-2222-2222-222222222222', 'Pune, Maharashtra', '2023-01-15', 35000),
('33333333-3333-3333-3333-333333333333', 'Pune, Maharashtra', '2023-03-01', 18000),
('44444444-4444-4444-4444-444444444444', 'Pune, Maharashtra', '2023-06-10', 18000);

-- Shifts
INSERT INTO shifts (id, name, start_time, end_time, sequence) VALUES
('a1111111-1111-1111-1111-111111111111', 'Shift 1', '06:00', '14:00', 1),
('a2222222-2222-2222-2222-222222222222', 'Shift 2', '14:00', '22:00', 2),
('a3333333-3333-3333-3333-333333333333', 'Shift 3', '22:00', '06:00', 3);

-- Tanks
INSERT INTO tanks (id, name, fuel_type, capacity, current_stock, low_stock_threshold) VALUES
('b1111111-1111-1111-1111-111111111111', 'Petrol Tank 1', 'petrol', 20000, 12500, 3000),
('b2222222-2222-2222-2222-222222222222', 'Diesel Tank 1', 'diesel', 25000, 15800, 3000);

-- Fuel rates (current)
INSERT INTO fuel_rates (fuel_type, rate, created_by) VALUES
('petrol', 106.50, '11111111-1111-1111-1111-111111111111'),
('diesel', 92.75,  '11111111-1111-1111-1111-111111111111');

-- Nozzles
INSERT INTO nozzles (id, nozzle_number, fuel_type, tank_id, assigned_operator_id, status) VALUES
('c1111111-1111-1111-1111-111111111111', 'N1', 'petrol', 'b1111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', 'running'),
('c2222222-2222-2222-2222-222222222222', 'N2', 'petrol', 'b1111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444444', 'running'),
('c3333333-3333-3333-3333-333333333333', 'N3', 'diesel', 'b2222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', 'running'),
('c4444444-4444-4444-4444-444444444444', 'N4', 'diesel', 'b2222222-2222-2222-2222-222222222222', NULL, 'stopped');

-- Standing shift assignment (one-time setup — applies every day, no daily re-assignment)
UPDATE users SET default_shift_id = 'a1111111-1111-1111-1111-111111111111'
WHERE id IN ('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444');

-- Inventory items
INSERT INTO inventory_items (name, category, unit, purchase_rate, sale_rate, stock_qty, low_stock_threshold) VALUES
('Engine Oil 1L (Petrol)', 'oil', 'bottle', 250, 320, 40, 10),
('Engine Oil 1L (Diesel)', 'oil', 'bottle', 270, 340, 35, 10),
('Coolant 1L', 'coolant', 'bottle', 150, 200, 25, 5),
('Grease 500g', 'grease', 'tin', 180, 240, 15, 5),
('Wiper Blade', 'accessory', 'pcs', 120, 180, 20, 5);

-- Demo customer
INSERT INTO customers (id, customer_code, name, mobile, vehicle_number, address, credit_limit, outstanding_balance, created_by) VALUES
('d1111111-1111-1111-1111-111111111111', 'CUST-0001', 'Sharma Transport Co.', '9812345678', 'MH12AB1234', 'MIDC, Pune', 50000, 0, '11111111-1111-1111-1111-111111111111');
