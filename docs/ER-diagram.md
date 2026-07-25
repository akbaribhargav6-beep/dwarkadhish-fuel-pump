# Fuel Station ERP — Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| EMPLOYEE_DETAILS : has
    USERS ||--o{ SALARIES : earns
    USERS ||--o{ ATTENDANCE : logs
    USERS ||--o{ SHIFT_ASSIGNMENTS : assigned
    USERS ||--o{ NOZZLES : "assigned to"
    USERS ||--o{ DAILY_ENTRIES : submits
    USERS ||--o{ DAILY_ENTRIES : approves
    USERS ||--o{ CUSTOMERS : creates
    USERS ||--o{ CREDIT_TRANSACTIONS : records
    USERS ||--o{ SYSTEM_LOGS : performs
    USERS ||--o{ NOTIFICATIONS : receives

    SHIFTS ||--o{ SHIFT_ASSIGNMENTS : has
    SHIFTS ||--o{ ATTENDANCE : during
    SHIFTS ||--o{ DAILY_ENTRIES : during

    TANKS ||--o{ TANK_PURCHASES : replenished_by
    TANKS ||--o{ NOZZLES : feeds

    NOZZLES ||--o{ DAILY_ENTRIES : records
    NOZZLES ||--o{ SHIFT_ASSIGNMENTS : "used in"

    DAILY_ENTRIES ||--o| CASH_DENOMINATIONS : has
    DAILY_ENTRIES ||--o{ UPI_TRANSACTIONS : has
    DAILY_ENTRIES ||--o{ CREDIT_TRANSACTIONS : generates
    DAILY_ENTRIES ||--o{ INVENTORY_TRANSACTIONS : includes

    CUSTOMERS ||--o{ CREDIT_TRANSACTIONS : has

    INVENTORY_ITEMS ||--o{ INVENTORY_TRANSACTIONS : has

    USERS {
        uuid id PK
        varchar login_id UK
        varchar password_hash
        enum role
        varchar name
        varchar status
    }
    EMPLOYEE_DETAILS {
        uuid id PK
        uuid user_id FK
        text address
        date date_of_joining
        numeric monthly_salary
    }
    SHIFTS {
        uuid id PK
        varchar name
        time start_time
        time end_time
        smallint sequence
    }
    TANKS {
        uuid id PK
        varchar name
        enum fuel_type
        numeric capacity
        numeric current_stock
    }
    NOZZLES {
        uuid id PK
        varchar nozzle_number UK
        enum fuel_type
        uuid tank_id FK
        uuid assigned_operator_id FK
        enum status
    }
    DAILY_ENTRIES {
        uuid id PK
        date entry_date
        uuid shift_id FK
        uuid nozzle_id FK
        uuid operator_id FK
        numeric opening_meter
        numeric closing_meter
        numeric testing_liters
        numeric fuel_rate
        numeric sales_liters
        numeric sales_value
        numeric upi_amount
        numeric credit_amount
        numeric cash_amount
        numeric received_cash
        numeric difference
        enum status
    }
    CUSTOMERS {
        uuid id PK
        varchar customer_code UK
        varchar name
        varchar mobile
        numeric credit_limit
        numeric outstanding_balance
    }
    CREDIT_TRANSACTIONS {
        uuid id PK
        uuid customer_id FK
        uuid daily_entry_id FK
        enum type
        numeric amount
        numeric balance_after
    }
    INVENTORY_ITEMS {
        uuid id PK
        varchar name
        enum category
        numeric stock_qty
    }
    INVENTORY_TRANSACTIONS {
        uuid id PK
        uuid item_id FK
        enum type
        numeric quantity
        numeric rate
    }
    SYSTEM_LOGS {
        uuid id PK
        uuid user_id FK
        varchar action
        varchar module
        timestamptz created_at
    }
```

See [schema.sql](../database/schema.sql) for the full DDL (types, constraints, indexes, triggers).
