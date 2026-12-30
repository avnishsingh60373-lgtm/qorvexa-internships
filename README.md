# Qorvexa Internships

Full-stack project-based virtual internship platform built with **Next.js 15**, **Express**, and **MongoDB**.

## Security Warning: Rotate Any Previously Hardcoded Secrets

> **IMPORTANT:** Earlier development versions of `backend/src/config/env.js` contained placeholder fallback strings for `JWT_STUDENT_SECRET`, `JWT_ADMIN_SECRET`, and `ADMIN_PASSWORD`. Those literals have been removed from the source code, **but any secret or password that was previously committed or hardcoded in Git history must be treated as exposed and rotated immediately** before deploying to production.
>
> Also untrack any previously committed JSON backups before pushing:
> ```bash
> git rm --cached backups/qorvexa-backup-2026-12-23.json backups/qorvexa-backup-2026-12-27.json
> ```

## Environment Setup

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set strong unique values for:
   - `MONGODB_URI` (authenticated connection string in production with IP allowlist)
   - `JWT_STUDENT_SECRET` and `JWT_ADMIN_SECRET` (separate 32–64+ char random secrets)
   - `ADMIN_USER_ID`, `ADMIN_PASSWORD`, `ADMIN_EMAIL`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (when live)
3. Never commit `.env` or `backups/` (both are listed in `.gitignore`).

## Running Locally

```bash
npm run install:all
npm run seed
npm run dev
```

- Student Portal: `http://localhost:3000`
- Admin Portal: `http://localhost:3000/admin/login`
- Backend Health: `http://localhost:5000/api/health`
