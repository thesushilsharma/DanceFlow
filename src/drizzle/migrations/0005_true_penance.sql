UPDATE "payments" SET "status" = 'completed' WHERE "status" = 'paid';--> statement-breakpoint
UPDATE "payments" SET "status" = 'refunded' WHERE "status" = 'cancelled';--> statement-breakpoint
UPDATE "payments" SET "status" = 'failed' WHERE "status" NOT IN ('pending', 'completed', 'failed', 'refunded');--> statement-breakpoint
ALTER TABLE "payments" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "payments" ALTER COLUMN "status" SET DATA TYPE "public"."payment_status" USING "status"::"public"."payment_status";--> statement-breakpoint
ALTER TABLE "payments" ALTER COLUMN "status" SET DEFAULT 'completed'::"public"."payment_status";--> statement-breakpoint
ALTER TABLE "enrollments" ADD COLUMN "payment_id" uuid;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "payment_group_id" uuid;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "session_id" uuid;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_session_id_class_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."class_sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_payments_payment_group_id" ON "payments" ("payment_group_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_enrollments_payment_id" ON "enrollments" ("payment_id");
