import pg from "pg";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import dotenv from "dotenv";

// Load env
dotenv.config({ path: ".env.local" });

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const sql = `
DO $$ BEGIN
  CREATE TYPE "public"."discount_type" AS ENUM('percentage', 'fixed');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE "public"."offer_status" AS ENUM('active', 'inactive', 'expired', 'scheduled');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE "public"."offer_type" AS ENUM('festive', 'staff', 'season', 'referral', 'student', 'flash', 'other');
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS "offers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "title" text NOT NULL,
  "description" text,
  "offer_type" text NOT NULL,
  "discount_type" text DEFAULT 'percentage' NOT NULL,
  "discount_value" numeric(10, 2) NOT NULL,
  "min_purchase_amount" numeric(10, 2),
  "max_discount_amount" numeric(10, 2),
  "coupon_code" text,
  "usage_limit" integer,
  "usage_count" integer DEFAULT 0,
  "start_date" date NOT NULL,
  "end_date" date,
  "applicable_to" text[],
  "status" text DEFAULT 'active' NOT NULL,
  "notes" text,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
`;

try {
  await pool.query(sql);
  console.log("✅  offers table created successfully");
} catch (err) {
  console.error("❌  Migration error:", err.message);
} finally {
  await pool.end();
}
