import { Migration } from '@medusajs/framework/mikro-orm/migrations';

export class Migration20260908150000 extends Migration {

  async up(): Promise<void> {
    this.addSql('create table if not exists "contact_details" ("id" text not null, "handle" text not null, "facebook_url" text not null default \'\', "instagram_url" text not null default \'\', "address" text not null default \'\', "google_maps_url" text not null default \'\', "phone" text not null default \'\', "email" text not null default \'\', "hours_ro" text not null default \'\', "hours_en" text not null default \'\', "intro_ro" text not null default \'\', "intro_en" text not null default \'\', "is_published" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "contact_details_pkey" primary key ("id"));');
    this.addSql('CREATE UNIQUE INDEX IF NOT EXISTS "IDX_contact_details_handle_unique" ON "contact_details" (handle) WHERE deleted_at IS NULL;');
    this.addSql('CREATE INDEX IF NOT EXISTS "IDX_contact_details_deleted_at" ON "contact_details" (deleted_at) WHERE deleted_at IS NULL;');
  }

  async down(): Promise<void> {
    this.addSql('drop table if exists "contact_details" cascade;');
  }

}
