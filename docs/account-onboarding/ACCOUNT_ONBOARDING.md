# Account onboarding

The dashboard displays a blocking, blurred-backdrop two-card onboarding wizard after authentication whenever the account is missing any required profile field or has no saved goals.

## Step 1 — Personal details

- First and last name
- Date of birth with separate day/month/year fields; Persian locale uses the Solar Hijri calendar and converts to a Gregorian ISO date for storage, while other locales use Gregorian dates.
- Province and city

## Step 2 — Goals and aspirations

Users can save 1–20 goals. Each goal has a title and an expected maximum completion period from 1 to 600 months. The goals are owned by the authenticated account; the API never accepts a client-supplied user ID.

## API

- `GET /users/me/onboarding`
- `PATCH /users/me/onboarding/profile`
- `PATCH /users/me/onboarding/goals`

All routes require JWT authentication. Profile and goals are scoped using the authenticated subject.

## Database migration

The additive SQL migration is:

`apps/backend/migrations/app/20261229T1900_add_account_onboarding.sql`

After syncing this branch and configuring `apps/backend/.env`, apply it explicitly from the repository root:

```powershell
npm run db:migrate:onboarding --workspace=apps/backend
```

The migration runner uses `DATABASE_URL`, is safe to re-run, and does not run automatically during application startup. No local, staging, or production database was modified as part of the Git changes.

The legacy Prisma schema and Prisma 8 contract source include the new profile fields and `UserGoal` model. The runtime onboarding repository uses parameterized PostgreSQL queries so the generated Prisma contract artifacts are not required to access the new table.
