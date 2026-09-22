import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20260825145937 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "company" add column if not exists "vat_number" text null;`);
    this.addSql(`alter table if exists "company" add column if not exists "registration_number" text null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "company" drop column if exists "vat_number";`);
    this.addSql(`alter table if exists "company" drop column if exists "registration_number";`);
  }

}
