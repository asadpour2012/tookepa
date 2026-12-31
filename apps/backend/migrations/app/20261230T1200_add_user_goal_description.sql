BEGIN;
ALTER TABLE "public"."UserGoal"
  ADD COLUMN IF NOT EXISTS "description" text;
COMMIT;
