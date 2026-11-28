# Church Finance

Tithes, offerings and expenses with weekly/monthly reports and Excel export.
Next.js 15 (App Router, TypeScript) · MySQL on TiDB Cloud · Vercel · GitHub.

## Roles
- **Admin**: everything finance officers can do, plus reports and Excel export, settings (church name, opening balance, collection and expense types), user management, and voiding entries.
- **Finance officer**: records collections and expenses and views them. No reports, settings or voiding.

## Rules enforced
- An expense is rejected if it exceeds the available balance (opening balance + active collections - active expenses). The check and the insert run in one transaction that locks the `settings` row, so two officers cannot overspend at the same time.
- Entries are never edited or deleted. An admin voids them with a reason; voided entries are excluded from balances and reports. Voiding a collection is refused if it would make the balance negative.
- Dates cannot be in the future. Amounts are positive with at most 2 decimals and stored as `DECIMAL(14,2)`.
- Weeks run Sunday to Saturday. Months are calendar months.

## Setup
1. **TiDB Cloud**: create a cluster (Starter is fine), create a database `church_finance`, open *Connect* and copy host, port (4000), user and password.
2. **GitHub**: create a private repo and push this folder.
3. **Local**: `cp .env.example .env.local`, fill it in (`AUTH_SECRET` from `openssl rand -base64 48`), then:
   ```
   npm install
   npm run db:migrate        # creates tables and default types
   npm run db:seed-admin     # creates the first admin from ADMIN_* variables
   npm run dev
   ```
4. **Vercel**: import the GitHub repo, add the same variables from `.env.example` (everything except `ADMIN_*`) in Project Settings -> Environment Variables, deploy. In Settings -> Functions, pick the region closest to your TiDB cluster.
5. Sign in, change nothing else until you have set the church name and opening balance under **Settings**. Remove `ADMIN_PASSWORD` from your local env file afterwards.

## Best practices included
- Passwords hashed with bcrypt (cost 12); 10+ characters with letter and number; lockout for 15 minutes after 5 failed sign-ins; generic login errors.
- Signed, httpOnly, SameSite=Lax session cookie (8 hours). Role and active status are re-read from the database on every request.
- Authorisation is checked in every page, server action and API route, not just middleware.
- All SQL is parameterised; all input validated with zod; table names come from a fixed allow-list.
- Security headers (HSTS, frame denial, nosniff, referrer policy); TLS 1.2+ to TiDB with certificate verification.
- Audit log (`audit_log`) for sign-ins, entries, voids, settings, user and report actions.
- No secrets in git (`.env*` ignored).

## Not included yet
Self-service password change, audit log screen, password-reset by email, foreign keys (add them if your TiDB version supports them), automated tests. Back up the database via TiDB Cloud backups.
