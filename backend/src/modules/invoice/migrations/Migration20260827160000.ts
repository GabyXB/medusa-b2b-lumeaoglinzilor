import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20260827160000 extends Migration {
  async up(): Promise<void> {
    this.addSql(`create table if not exists "invoice" (
      "id" text not null,
      "order_id" text not null,
      "display_id" integer null,
      "series" text not null,
      "number" integer not null,
      "formatted_number" text not null,
      "issued_at" timestamptz not null,
      "currency_code" text not null,
      "subtotal" numeric not null default 0,
      "raw_subtotal" jsonb not null default '{"value":"0","precision":20}'::jsonb,
      "vat_rate" numeric not null default 0,
      "raw_vat_rate" jsonb not null default '{"value":"0","precision":20}'::jsonb,
      "vat_amount" numeric not null default 0,
      "raw_vat_amount" jsonb not null default '{"value":"0","precision":20}'::jsonb,
      "total" numeric not null default 0,
      "raw_total" jsonb not null default '{"value":"0","precision":20}'::jsonb,
      "payment_method_label" text not null default '',
      "customer_name" text not null default '',
      "customer_email" text not null default '',
      "billing_snapshot" jsonb null,
      "issuer_snapshot" jsonb null,
      "lines_snapshot" jsonb null,
      "pdf_file_id" text null,
      "pdf_url" text null,
      "email_sent_at" timestamptz null,
      "created_at" timestamptz not null default now(),
      "updated_at" timestamptz not null default now(),
      "deleted_at" timestamptz null,
      constraint "invoice_pkey" primary key ("id")
    );`);
    this.addSql(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_invoice_order_id_unique" ON "invoice" ("order_id") WHERE deleted_at IS NULL;`
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_invoice_deleted_at" ON "invoice" ("deleted_at") WHERE deleted_at IS NULL;`
    );

    this.addSql(`create table if not exists "invoice_counter" (
      "id" text not null,
      "series" text not null,
      "year" integer not null,
      "last_seq" integer not null default 0,
      "created_at" timestamptz not null default now(),
      "updated_at" timestamptz not null default now(),
      "deleted_at" timestamptz null,
      constraint "invoice_counter_pkey" primary key ("id"),
      constraint "invoice_counter_series_year_unique" unique ("series", "year")
    );`);
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_invoice_counter_deleted_at" ON "invoice_counter" ("deleted_at") WHERE deleted_at IS NULL;`
    );
  }

  async down(): Promise<void> {
    this.addSql('drop table if exists "invoice" cascade;');
    this.addSql('drop table if exists "invoice_counter" cascade;');
  }
}
