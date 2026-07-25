# Fuel Station ERP — API Reference

Base URL: `http://localhost:5000/api`. All routes except `/auth/login` require `Authorization: Bearer <token>`.

## Auth
| Method | Route | Roles | Notes |
|---|---|---|---|
| POST | `/auth/login` | public | `{ loginId, password }` → token + user. Marks attendance login for operators. |
| POST | `/auth/logout` | any | Marks attendance logout + working hours. |
| GET | `/auth/me` | any | Current user profile. |

## Users / Employees
`GET/POST /users`, `GET/PUT/DELETE /users/:id`, `POST /users/:id/reset-password`, `POST /users/:id/photo`, `POST /users/:id/documents`, `GET/POST /users/:id/salaries` — admin & manager (manager scoped to operator-role accounts only).

## Shifts
`GET/POST /shifts`, `GET/PUT/DELETE /shifts/:id` (admin write), `GET /shifts/assignments?date=`, `POST /shifts/:id/assign`.

## Tanks & Rates
`GET/POST /tanks`, `GET/PUT/DELETE /tanks/:id`, `GET/POST /tanks/:id/purchases`, `GET /tanks/rates/current`, `GET /tanks/rates/history`, `POST /tanks/rates` (admin).

## Nozzles
`GET/POST /nozzles` (operators see only their assigned nozzle), `GET/PUT/DELETE /nozzles/:id` (admin write).

## Attendance
`GET /attendance`, `GET /attendance/summary` (admin/manager).

## Customers / Credit (Udhaar Khata)
`GET/POST /customers`, `GET/PUT/DELETE /customers/:id`, `GET /customers/:id/ledger`, `POST /customers/:id/transactions` (`type: credit|payment`), `GET /customers/outstanding-report`.

## Daily Entries
`GET /daily-entries`, `GET /daily-entries/:id`, `GET /daily-entries/opening-meter?nozzleId=&fuelType=`, `POST /daily-entries` (operator submit), `PUT /daily-entries/:id` (operator resubmit), `POST /daily-entries/:id/approve`, `POST /daily-entries/:id/reject` (admin/manager).

## Day Book
`GET /day-book?date=` → `{ summary, shiftWise, operatorWise, nozzleWise }` (admin/manager).

## Inventory
`GET/POST /inventory`, `GET/PUT/DELETE /inventory/:id`, `POST /inventory/:id/purchase`, `POST /inventory/:id/sell`, `GET /inventory/transactions`.

## Dashboard
`GET /dashboard?date=` — role-aware (admin/manager get the full station view, operators get their own nozzles/shift).

## Reports
`GET /reports/types`, `GET /reports/:type?from=&to=&shiftId=&operatorId=&nozzleId=&fuelType=&customerId=` (admin/manager). Types: `daily, shift, nozzle, fuel-sales, employee, attendance, salary, credit, customer-ledger, inventory, fuel-stock, tank, cash, upi, difference, testing, operator-performance, monthly, yearly`.

## System Logs
`GET /logs?userId=&module=&action=&from=&to=&page=&pageSize=` (admin only).

## Notifications
`GET /notifications?unreadOnly=`, `POST /notifications/:id/read`, `POST /notifications/read-all`.

## Settings
`GET /settings`, `PUT /settings` (admin), `POST /settings/logo` (admin).
