# Fuel Station ERP

Enterprise petrol pump management system — React + Tailwind + shadcn/ui frontend, Node/Express backend, PostgreSQL database, JWT auth with 3-role RBAC (Admin / Manager / Operator).

## Prerequisites

- Node.js 18+
- PostgreSQL 14+ (running locally or reachable over the network)

## 1. Create the database

```bash
createdb fuel_station_erp
# or, from psql:
# CREATE DATABASE fuel_station_erp;
```

Load the schema and seed data:

```bash
psql -U postgres -d fuel_station_erp -f database/schema.sql
psql -U postgres -d fuel_station_erp -f database/seed.sql
```

`schema.sql` creates all tables, enums, constraints, indexes, and triggers (see [docs/ER-diagram.md](ER-diagram.md)). `seed.sql` adds demo users, shifts, tanks, nozzles, fuel rates, inventory items, and one demo customer.

## 2. Backend setup

```bash
cd backend
cp .env.example .env
# edit .env with your PostgreSQL credentials and a real JWT_SECRET
npm install
npm run dev
```

The API listens on `http://localhost:5000` (health check at `/health`).

## 3. Frontend setup

```bash
cd frontend
npm install
npm run dev
```

The app runs on `http://localhost:5174` (Vite dev server proxies `/api` to the backend, so no `.env` is required for local dev — copy `.env.example` to `.env` only if you point the frontend at a different backend URL).

## 4. Log in

| Role | Login ID | Password |
|---|---|---|
| Admin | `admin` | `Admin@123` |
| Manager | `manager` | `Manager@123` |
| Operator | `op1` | `Operator@123` |
| Operator | `op2` | `Operator@123` |

**Change these passwords** (or reset via Admin → Employee Management) before using this in anything beyond a local demo.

## Project structure

```
fuel-station-erp/
  backend/    Express API — src/modules/<domain>/{routes,controller,service}.js
  frontend/   React + Vite — src/{pages,components,api,lib,context,layouts}
  database/   schema.sql (DDL) + seed.sql (demo data)
  docs/       This file, ER-diagram.md, API-list.md
```

## Notable design choices

- **No ORM** — the backend uses raw `pg` with an explicit service layer, so every business rule (meter-reading chaining, ledger balances, transactional stock deduction) is plain, auditable SQL.
- **PDF / Excel / CSV exports and receipt printing run entirely client-side** (`jspdf`, `xlsx`, browser `window.print()`), so there are no server-side rendering dependencies to deploy.
- **WhatsApp share** first tries the browser's native Web Share API with the generated PDF attached (`frontend/src/lib/whatsapp.js`) — on Android Chrome, iOS Safari, and other browsers that support file sharing, this opens the OS share sheet with the PDF already attached; picking WhatsApp there sends the real file. Where a browser doesn't support sharing files (most desktop browsers), it falls back to a `wa.me` deep link with a prefilled message plus an automatic PDF download, and the user attaches the file manually — there's no WhatsApp Business API credential wired in, so no path can silently send on its own. Configure the pump's WhatsApp number under Admin → Settings. From Credit Management → a customer's ledger, "Download Ledger PDF" / "Share on WhatsApp" produce a full statement (all transactions + running balance); the same pattern also covers single-transaction receipts.
- **RBAC is enforced server-side** in `backend/src/middleware/rbac.middleware.js` and scoped further inside services (e.g. operators can only see their own assigned nozzles; managers can only manage operator-role accounts). Frontend route guards are a UX convenience only.
- **Every mutating request is audit-logged** to `system_logs` via `backend/src/middleware/auditLog.js`, visible under Admin → System Logs.
- Operator Daily Entry and Quick Credit forms autosave drafts to `localStorage` (cleared on successful submit) so in-progress work survives a refresh or accidental navigation; the database row is only created once the operator submits.

## Known limitations / next steps

- Bundle size warning on `npm run build` (jsPDF + xlsx + recharts) — fine for internal/LAN use; consider route-level code-splitting if this becomes a public-facing deployment.
- No automated test suite included — verify critical flows (submit → approve/reject, credit ledger, inventory deduction) against a real Postgres instance before going to production.
