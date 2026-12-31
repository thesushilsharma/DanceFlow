import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: ".env.local" });

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const sql = `
CREATE TABLE IF NOT EXISTS "class_sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "class_id" uuid NOT NULL REFERENCES "classes"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "song_title" text,
  "artist" text,
  "choreography_notes" text,
  "start_date" date NOT NULL,
  "end_date" date,
  "tuition_fee" numeric(10, 2),
  "max_capacity" integer,
  "status" text DEFAULT 'upcoming' NOT NULL,
  "notes" text,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "offer_classes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "offer_id" uuid NOT NULL REFERENCES "offers"("id") ON DELETE CASCADE,
  "class_id" uuid NOT NULL REFERENCES "classes"("id") ON DELETE CASCADE,
  "created_at" timestamp DEFAULT now() NOT NULL
);

ALTER TABLE "enrollments"
  ADD COLUMN IF NOT EXISTS "session_id" uuid REFERENCES "class_sessions"("id") ON DELETE SET NULL;

ALTER TABLE "enrollments"
  ADD COLUMN IF NOT EXISTS "notes" text;
`;

try {
  await pool.query(sql);
  console.log(
    "✅  class_sessions, offer_classes tables created; enrollments updated.",
  );
} catch (err) {
  console.error("❌  Migration error:", err.message);
} finally {
  await pool.end();
}
