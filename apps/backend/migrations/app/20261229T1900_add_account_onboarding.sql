BEGIN;
ALTER TABLE "public"."User"
  ADD COLUMN IF NOT EXISTS "birthDate" date,
  ADD COLUMN IF NOT EXISTS "province" text,
  ADD COLUMN IF NOT EXISTS "city" text;

CREATE TABLE IF NOT EXISTS "public"."UserGoal" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "public"."User"("id") ON DELETE CASCADE,
  "title" text NOT NULL CHECK (char_length(btrim("title")) BETWEEN 2 AND 200),
  "targetMonths" integer NOT NULL CHECK ("targetMonths" BETWEEN 1 AND 600),
  "position" integer NOT NULL DEFAULT 0,
  "createdAt" timestamptz(3) NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "UserGoal_userId_position_idx"
  ON "public"."UserGoal" ("userId", "position");
COMMIT;
