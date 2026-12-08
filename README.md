# NLCF Worship Ministry — Equipment Borrowing System

Digital version of the **Equipment Borrowing and Accountability Agreement** for
New Life in Christ Fellowship, Inc. (Mother Church), Worship Ministry.

## Tech stack

- **Next.js 16** (App Router, Turbopack) + TypeScript + Tailwind CSS 4
- **NextAuth (Auth.js v5)** — Sign in with Google
- **Prisma 7 + SQLite** (local dev) → PostgreSQL (production, planned)
- **Vercel** hosting (planned)

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
```

The database is created automatically at `prisma/dev.db`.
After changing `prisma/schema.prisma`, run:

```bash
npm run db:migrate
```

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
src/lib/prisma.ts         # Prisma client (SQLite driver adapter)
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
- [ ] **Phase 5** — Deploy (Vercel + hosted database), go live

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
