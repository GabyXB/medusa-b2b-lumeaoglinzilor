import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20260914120000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "company" add column if not exists "iban" text null;`);
    this.addSql(`alter table if exists "company" add column if not exists "is_vat_payer" boolean not null default false;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "company" drop column if exists "iban";`);
    this.addSql(`alter table if exists "company" drop column if exists "is_vat_payer";`);
  }

}
