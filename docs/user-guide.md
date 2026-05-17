# Travel Booking — User Guide

## Overview
This guide explains the main user-facing screens in the ReportPanel frontend and the backend API endpoints they interact with. Use this to understand how to perform common tasks (authentication, manage expenses, budgets, reports) and to test the API directly.

Base API mount points (backend):
- Authentication: `POST /auth/login` (mounted at `/auth`)
- Users: `/users`
- Expenses and related features: `/expenses` (protected — requires auth)

Note: the backend mounts routes in `src/app.ts` — see [src/app.ts](src/app.ts) for details.

---

## Quick start (developer)
Start the backend and frontend using the project `package.json` scripts.

Backend (from `Travel-booking-backend-revamp`):

```bash
npm install
npm run dev
```

Frontend (from `reportpanel`):

```bash
npm install
npm run dev
```

The frontend communicates with the backend APIs; the `/expenses` routes require a Bearer token in the `Authorization` header.

---

## Authentication Screens
Files: LoginForm, RegisterForm, ForgotPasswordForm, ResetPasswordForm
Location: `reportpanel/src/component/auth/`

- Login
  - UI: `LoginForm.jsx`
  - API: `POST /auth/login`
  - Request: `{ email, password }`
  - Response: JWT token (store in client `storage.js`) and user object
  - Use: populates session and allows access to protected screens (expenses, reports)

- Register
  - UI: `RegisterForm.jsx`
  - API: `POST /users` (create user)

- Forgot / Reset Password
  - UI: `ForgotPasswordForm.jsx`, `ResetPasswordForm.jsx`
  - These forms call the auth/user endpoints implemented in the backend modules (see `src/modules/auth` and `src/modules/user` files).

---

## Dashboard (Overview)
Files: DashboardLayout, widgets, charts
Location: `reportpanel/src/layout/` and `reportpanel/src/component/widgets/` and `reportpanel/src/component/charts/`

Key widgets and mapping:
- `StatCard`, `SummaryCard`, `MiniChartCard` — visualizations and quick stats (calls to various `/expenses/reports/*` endpoints)
- Charts (`AreaChartCard`, `BarChartCard`, `PieChartCard`, `LineChartCard`) — show trends using `/expenses/reports/monthly`, `/expenses/reports/yearly`, and category/payment method endpoints
- RecentActivity / TransactionList — shows recent transactions; backed by `GET /expenses/transactions`

---

## Expenses: CRUD and Workspace Setup
Files: ExpenseForm.jsx, TransactionList.jsx, ExpenseCard.jsx, BudgetProgress.jsx
Location: `reportpanel/src/component/expense/`

Primary endpoints (all under `/expenses` and require authorization):
- Workspace bootstrap: `POST /expenses/bootstrap` — initial setup
- Transactions:
  - `GET /expenses/transactions` — list transactions
  - `POST /expenses/transactions` — create transaction
  - `PATCH /expenses/transactions/:id` — update transaction
  - `DELETE /expenses/transactions/:id` — delete transaction
- Wallets:
  - `GET /expenses/wallets`, `POST /expenses/wallets`, `PATCH /expenses/wallets/:id`, `DELETE /expenses/wallets/:id`
- Categories, Tags, Payment Methods — full CRUD via `/expenses/categories`, `/expenses/tags`, `/expenses/payment-methods`

Examples:
- Create transaction (curl):

```bash
curl -X POST https://api.example.com/expenses/transactions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "amount": 50, "currency": "USD", "categoryId": "<id>", "walletId": "<id>", "note": "Taxi" }'
```

- List transactions:

```bash
curl -H "Authorization: Bearer $TOKEN" https://api.example.com/expenses/transactions
```

---

## Budgets and Goals
Endpoints:
- `GET /expenses/budgets`, `POST /expenses/budgets`, `PATCH /expenses/budgets/:id`, `DELETE /expenses/budgets/:id`
- Saving goals: `GET /expenses/saving-goals`, `POST /expenses/saving-goals`, `PATCH /expenses/saving-goals/:id`, `DELETE /expenses/saving-goals/:id`

UI: BudgetProgress, MonthlySummary — show budget consumption and progress toward goals.

---

## Reports & Insights
Common endpoints:
- Summary and category reports: `GET /expenses/reports/summary`, `GET /expenses/reports/category`
- Monthly/yearly: `/expenses/reports/monthly`, `/expenses/reports/yearly`
- Export: `GET /expenses/reports/export`
- Insights & AI features: `/expenses/insights`, `/expenses/ai/*` (auto-category, receipt OCR, voice entry, chat)

UI: charts and `AreaChartCard`, `PieChartCard`, `LineChartCard` visualize these endpoints.

---

## Groups, Shared Budgets, and Teams
Endpoints cover groups and membership management:
- Groups: `GET /expenses/groups`, `POST /expenses/groups`, `GET /expenses/groups/:id/report`
- Members: `POST /expenses/groups/:id/members`, `PATCH /expenses/groups/:id/members/:memberId`, `DELETE /expenses/groups/:id/members/:memberId`
- Shared budgets: `POST /expenses/groups/:id/shared-budgets`, `PATCH /expenses/shared-budgets/:id`

UI: collaborative views and group reports in the frontend modules.

---

## Notifications, Support & Admin
- Notifications: `GET /expenses/notifications`, `PATCH /expenses/notifications/:id/read`
- Support tickets: `GET /expenses/support-tickets`, `POST /expenses/support-tickets`, `PATCH /expenses/support-tickets/:id` (role-restricted for updates)
- Admin endpoints: `/expenses/admin/*` provide admin dashboards, user lists, plans, coupons management. These endpoints require admin/business_admin role.

---

## Users
- Create and manage users via `/users` endpoints (see `src/modules/user/user.route.ts`):
  - `POST /users` — create user
  - `GET /users` — list users (requires auth)
  - `GET /users/:id` — get profile
  - `PATCH /users/:id` — update
  - `DELETE /users/:id` — delete

UI: profile screens and user management pages reference these endpoints.

---

## Helpful Developer Notes
- Check the backend route mounts and middleware in `src/app.ts` ([src/app.ts](src/app.ts)).
- Backend route files are in `src/modules/*` (auth, user, expense). See: 
  - `src/modules/auth/auth.route.ts` ([auth.route.ts](src/modules/auth/auth.route.ts))
  - `src/modules/user/user.route.ts` ([user.route.ts](src/modules/user/user.route.ts))
  - `src/modules/expense/expense.route.ts` ([expense.route.ts](src/modules/expense/expense.route.ts))
- Frontend components live in `reportpanel/src/component/` — key folders: `auth`, `expense`, `widgets`, `charts`, `table`.

---

## Common Troubleshooting
- 401 Unauthorized: ensure `Authorization: Bearer <token>` header is present for `/expenses` routes.
- Validation errors: backend uses `validateRequest` middleware — ensure payloads match the schemas in `src/modules/*/*.validation.ts`.

---

## Next steps (suggested)
- Add screenshots to this guide for each UI screen (Login, Dashboard, Expense form, Transaction list).
- Expand sample payloads for each endpoint and include response examples.
- Add Postman collection or OpenAPI spec for easier API testing.

---

End of guide.
