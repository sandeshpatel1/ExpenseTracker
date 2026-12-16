# Spendo - multi-company charge & expense tracker

One codebase, many centers. Each center (a "Company") has its own staff, price list, branding and entries,
isolated by a `company` field on every record.

```
backend/   Express + MongoDB (Mongoose) - controllers / routes / models / middleware / utils
frontend/  React (Vite) + Tailwind + Framer Motion, Apple-style design with light/dark
```

## Roles
- **superadmin** (you): signs in with just a username. Company Master (onboard / edit / suspend / subscriptions), All Users,
  "Manage" any center, and an audit log of every write you make while managing one.
  While managing a center, records you create (expenses, voids) are saved under **that center's admin**, never under
  your name. Only the superadmin Audit Log shows that it was you.
- **admin** (`owner` in the database): dashboard (click any stat to open its page), all entries with filters + CSV, team
  (including resetting staff passwords), center settings (prices, logo, colour).
- **staff**: only "Record Charge" and their own entries for today. The API refuses them totals and other people's entries.
  Staff **cannot change their own password**; their admin resets it from Team -> Password.
- Nothing is ever hard-deleted: users, companies, charges and expenses are soft-deleted and listed in the superadmin
  **Recycle Bin**, where they can be restored.

Login is `username@companycode` (for example `ravi@sharma`). There is no public sign-up.

## Run locally
```bash
cd backend && npm install && cp .env.example .env     # fill MONGO_URI, JWT_SECRET, SUPERADMIN_PASSWORD
npm run seed:superadmin && npm run dev                 # http://localhost:5000
cd ../frontend && npm install && cp .env.example .env && npm run dev   # http://localhost:5173
```
In `MONGO_URI`, URL-encode special characters in the password (`@` becomes `%40`) and put the database name before the `?`.

## Add a new company (no code changes)
Sign in as superadmin, Company Master, Onboard Center: name, code, and the first admin's username/password.
They sign in as `thatadmin@CODE`, add staff in Team, and set prices in Center Settings.

## Security
helmet, CORS limited to CLIENT_URL, mongo-sanitize, rate-limited /api/auth, bcrypt, JWT, role guard on every route,
tenant scope enforced server-side (`requireCompanyScope`), deactivated/expired centers blocked at login and per request,
superadmin writes audit-logged with passwords redacted, entries can be voided (with a reason) but never edited or deleted.

## Deploy (free)
Backend on Render/Railway (set the .env values, `CLIENT_URL` = your frontend URL), frontend on Netlify/Vercel
(`VITE_API_URL` = `https://your-backend/api`, build `npm run build`, publish `dist`).