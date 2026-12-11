CREATE TYPE "public"."category" AS ENUM('perishable', 'grocery');--> statement-breakpoint
CREATE TYPE "public"."movement_type" AS ENUM('receipt', 'receipt_correction', 'issue', 'daily_usage', 'waste', 'adjustment');--> statement-breakpoint
CREATE TYPE "public"."photo_kind" AS ENUM('receipt', 'issue');--> statement-breakpoint
CREATE TYPE "public"."photo_label" AS ENUM('delivery_note', 'goods', 'other');--> statement-breakpoint
CREATE TYPE "public"."purpose" AS ENUM('daily_cooking', 'event', 'damaged', 'other');--> statement-breakpoint
CREATE TYPE "public"."receipt_status" AS ENUM('pending', 'verified');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('admin', 'fnb_staff', 'hnc', 'head_ga', 'security', 'cook', 'cook_helper');--> statement-breakpoint
CREATE TYPE "public"."unit" AS ENUM('kg', 'pcs', 'botol');--> statement-breakpoint
CREATE TABLE "daily_closing_lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"closing_id" integer NOT NULL,
	"item_id" integer NOT NULL,
	"carry_in" numeric(12, 3) NOT NULL,
	"received" numeric(12, 3) NOT NULL,
	"leftover" numeric(12, 3) NOT NULL,
	"waste" numeric(12, 3) NOT NULL,
	"waste_reason" text,
	"used" numeric(12, 3) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_closings" (
	"id" serial PRIMARY KEY NOT NULL,
	"closing_date" date NOT NULL,
	"closed_by" integer NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "daily_closings_closing_date_unique" UNIQUE("closing_date")
);
--> statement-breakpoint
CREATE TABLE "issue_lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"issue_id" integer NOT NULL,
	"item_id" integer NOT NULL,
	"qty" numeric(12, 3) NOT NULL,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "issues" (
	"id" serial PRIMARY KEY NOT NULL,
	"taken_by" integer NOT NULL,
	"taken_at" timestamp with time zone NOT NULL,
	"purpose" "purpose" NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"unit" "unit" NOT NULL,
	"category" "category",
	"min_stock" numeric(12, 3),
	"active" boolean DEFAULT true NOT NULL,
	"created_by" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "items_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" "photo_kind" NOT NULL,
	"ref_id" integer NOT NULL,
	"label" "photo_label" DEFAULT 'other' NOT NULL,
	"storage_key" text NOT NULL,
	"uploaded_by" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "receipt_lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"receipt_id" integer NOT NULL,
	"item_id" integer NOT NULL,
	"qty_received" numeric(12, 3) NOT NULL,
	"qty_verified" numeric(12, 3),
	"note" text
);
--> statement-breakpoint
CREATE TABLE "receipts" (
	"id" serial PRIMARY KEY NOT NULL,
	"supplier_id" integer,
	"received_at" timestamp with time zone NOT NULL,
	"received_by" integer NOT NULL,
	"notes" text,
	"status" "receipt_status" DEFAULT 'pending' NOT NULL,
	"verified_by" integer,
	"verified_at" timestamp with time zone,
	"verify_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock_movements" (
	"id" serial PRIMARY KEY NOT NULL,
	"item_id" integer NOT NULL,
	"type" "movement_type" NOT NULL,
	"qty" numeric(12, 3) NOT NULL,
	"ref_id" integer,
	"created_by" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suppliers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "suppliers_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "role" NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "daily_closing_lines" ADD CONSTRAINT "daily_closing_lines_closing_id_daily_closings_id_fk" FOREIGN KEY ("closing_id") REFERENCES "public"."daily_closings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_closing_lines" ADD CONSTRAINT "daily_closing_lines_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_closings" ADD CONSTRAINT "daily_closings_closed_by_users_id_fk" FOREIGN KEY ("closed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_lines" ADD CONSTRAINT "issue_lines_issue_id_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issues"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_lines" ADD CONSTRAINT "issue_lines_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issues" ADD CONSTRAINT "issues_taken_by_users_id_fk" FOREIGN KEY ("taken_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipt_lines" ADD CONSTRAINT "receipt_lines_receipt_id_receipts_id_fk" FOREIGN KEY ("receipt_id") REFERENCES "public"."receipts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipt_lines" ADD CONSTRAINT "receipt_lines_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_received_by_users_id_fk" FOREIGN KEY ("received_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_verified_by_users_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "issues_taken_at_idx" ON "issues" USING btree ("taken_at");--> statement-breakpoint
CREATE INDEX "photos_ref_idx" ON "photos" USING btree ("kind","ref_id");--> statement-breakpoint
CREATE INDEX "receipts_received_at_idx" ON "receipts" USING btree ("received_at");--> statement-breakpoint
CREATE INDEX "receipts_status_idx" ON "receipts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "stock_movements_item_idx" ON "stock_movements" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "stock_movements_created_idx" ON "stock_movements" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "stock_movements_unique_ref" ON "stock_movements" USING btree ("type","ref_id","item_id");