# NLCF Worship Ministry — Equipment Borrowing System

Digital version of the **Equipment Borrowing and Accountability Agreement** for
New Life in Christ Fellowship, Inc. (Mother Church), Worship Ministry.

## Tech stack

- **Next.js 16** (App Router, Turbopack) + TypeScript + Tailwind CSS 4
- **NextAuth (Auth.js v5)** — Sign in with Google
- **Prisma 7 + PostgreSQL** — local `prisma dev` database on your PC, **Neon** in production
- **Vercel** hosting

## Quick start

```bash
npm install
npm run db:local     # start the local Postgres (runs in the background)
npm run db:migrate   # create the tables (first time, and after schema changes)
npm run dev          # http://localhost:3000
```

`npm run db:local` prints the connection string; `.env` should contain:

```
DATABASE_URL="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable"
```

After a PC restart, run `npm run db:local` again before `npm run dev`.

## Signing in

### Option A — Google sign-in (production)

1. Go to [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials)
2. **Create OAuth client ID** → Web application
3. Authorized redirect URI:
   `http://localhost:3000/api/auth/callback/google`
   (add `https://YOUR-DOMAIN/api/auth/callback/google` after deploying)
4. Copy the Client ID and Client Secret into `.env`:

   ```
   GOOGLE_CLIENT_ID="....apps.googleusercontent.com"
   GOOGLE_CLIENT_SECRET="..."
   ```

5. Restart the dev server. The login page now shows **Continue with Google**.

### Option B — Dev login (local testing only)

While `GOOGLE_CLIENT_ID` is empty **and** you run `npm run dev`, the login
page shows a **Dev login** form (any email + name). This is disabled in
production automatically.

### Admin accounts

- Everyone who signs in becomes a **User** by default.
- Emails listed in `ADMIN_EMAILS` (comma-separated in `.env`) become
  **Admin** automatically on sign-in.
- Admins can also promote other users from **Admin → Users & Roles**, and assign a
  leader title: Music Ministry Leader · Worship Director · Media Ministry
  Leader · Treasurer.

## Deploying (Neon + Vercel)

One-time setup, about 15 minutes.

### 1. Import the project on Vercel
1. [vercel.com/new](https://vercel.com/new) → import **Bryzsx/NLCF-System-** → Deploy.
   The first deploy fails because there is no database yet — that's expected.

### 2. Add the Neon database
1. In the Vercel project: **Storage → Create Database → Neon** (free plan), and
   connect it to the project for **Production, Preview and Development**.
2. This adds `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` automatically.
   Tables are created by `prisma migrate deploy` on every deploy
   (the `vercel-build` script).

### 3. Google sign-in
1. [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials)
   → **Create credentials → OAuth client ID** → *Web application*
   (configure the consent screen first if asked: External, app name "NLCF Worship Ministry").
2. **Authorized redirect URI:** `https://YOUR-PROJECT.vercel.app/api/auth/callback/google`
   (use your real Vercel domain; add `http://localhost:3000/api/auth/callback/google` too
   if you want Google sign-in locally).
3. Publish the consent screen (**Audience → Publish app**) so any Gmail user can sign in.

### 4. Environment variables (Vercel → Settings → Environment Variables)

| Name | Value |
|------|-------|
| `AUTH_SECRET` | a new random secret: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `GOOGLE_CLIENT_ID` | from step 3 |
| `GOOGLE_CLIENT_SECRET` | from step 3 |
| `ADMIN_EMAILS` | Gmail address(es) of the first admin(s), comma-separated |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | web-push public key (see *Notifications & PWA*) |
| `VAPID_PRIVATE_KEY` | web-push private key (keep secret) |
| `VAPID_SUBJECT` | e.g. `mailto:you@example.com` |
| `CRON_SECRET` | random string; guards the daily overdue cron |

Then **Deployments → ⋯ → Redeploy**.

### 5. First sign-in
1. Open the site and sign in with Google using an `ADMIN_EMAILS` address.
2. **Users & Roles:** give leaders their titles (Music Ministry Leader,
   Worship Ministry Director…) after they sign in once.
3. **Equipment:** add the ministry's real equipment.

The dev login form is never available in production.

## How it works

1. A member fills in **New Request** (items can be picked from the inventory) and
   signs the agreement on screen. They can cancel any time before release.
2. The **Music Ministry Leader**, then the **Worship Ministry Director**, review
   and sign (or reject with a reason). If nobody holds a title yet, any admin
   may sign that step.
3. A custodian (any admin) logs the **release**. Inventory items on the request
   switch to *Out on loan*.
4. On **return**, the custodian records each item's condition. Items come back
   as *Available*, or *Maintenance* if returned Poor/Damaged. Overdue loans are
   flagged on the dashboards.

## Notifications & PWA

- **In-app bell** in the top bar: unread badge, latest12 notifications,
  mark-as-read. Events: request submitted for review, approved, rejected,
  released, returned, cancelled, overdue, due today.
- **Web push**: click **Enable** in the bell dropdown to allow browser
  notifications (works with the app installed as a PWA / with the tab closed).
  Driven by `public/sw.js` + VAPID keys in `.env`.
- **Daily cron** (`/api/cron/overdue`, Vercel cron at 08:00 PH) flags overdue
  and due-today loans — guarded by `CRON_SECRET`.
- **Installable**: manifest + icons in `public/` → "Add to Home Screen" on
  phones, standalone window on desktop.

Regenerate VAPID keys with:

```bash
node -e "console.log(require('web-push').generateVAPIDKeys())"
```

## Exporting

- **Agreement PDF** — open a request and click **Print / PDF**, then choose
  *Save as PDF* in the print dialog. The page includes the drawn signatures
  and the release/return log.
- **Reports** — Admin → Reports: pick a date range (date of use), then
  **Export CSV** (opens in Excel / Google Sheets) or **Print report**.

## Roles

| Role | Access |
|------|--------|
| User | Create and track own borrowing requests, e-sign |
| Admin | Everything + approvals, custody log, inventory, user management, reports |

## Project structure

```
prisma/schema.prisma      # Database schema (users, requests, equipment, signatures, custody)
src/auth.ts               # NextAuth config (Google + dev login, roles)
src/proxy.ts              # Route protection (Next 16 "middleware")
src/lib/prisma.ts         # Prisma client (PostgreSQL driver adapter)
src/lib/session.ts        # requireUser / requireAdmin helpers
src/app/page.tsx          # Home = login screen (centered card)
src/app/login/            # Sign-in page + server actions
src/app/dashboard/        # User dashboard (my requests)
src/app/admin/            # Admin panel (users, approvals, out-on-loan)
src/app/admin/inventory/  # Equipment inventory CRUD
src/app/admin/borrowers/  # Borrower history (per-member track record)
src/app/admin/reports/    # Reports by date range + CSV export (reports/export)
src/app/print/requests/   # Printable agreement → browser "Save as PDF"
src/app/admin/users/      # Users & roles (one holder per leader title)
src/components/AppShell.tsx # Top bar + sidebar navigation (with to-do badges)
src/components/ui.tsx     # Shared UI: PageTitle, Panel, KpiCard, StatusBadge, Alert…
src/components/styles.ts  # Button / input class strings (client-safe)
```

## Roadmap

- [x] **Phase 1** — Auth (Google), roles, user + admin dashboards
- [x] **Phase 2** — Borrowing request form, e-signatures, approval chain
- [x] **Phase 3** — Release/return custody log, equipment inventory, overdue tracking
- [x] **Phase 4** — Borrower history, PDF export of the agreement, reports
- [x] **Phase 5a** — PostgreSQL (local `prisma dev` + Neon), Vercel build with migrations
- [x] **Phase 5b** — Neon DB + Google OAuth on Vercel, live at https://nlcf-worship.vercel.app
- [x] **Phase 6a** — Notifications (in-app bell + web push), PWA install, daily overdue cron, CI
- [x] **Phase 6b** — UI polish (visuals, mobile, forms, admin dashboard)
- [ ] **Phase 7** — Custom domain `nlcfchurch.com` (DNS at registrar → Vercel)

## Testing

End-to-end test (requires the dev server running on :3000):

```bash
npm run e2e
```

The test cleans up the data it creates when it passes. To remove leftover test
data manually (requests named "Test …", inventory items named "E2E …"):

```bash
npm run db:clear-test
```
