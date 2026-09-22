import { Migration } from '@medusajs/framework/mikro-orm/migrations';

export class Migration20260827120000 extends Migration {

  async up(): Promise<void> {
    this.addSql('create table if not exists "legal_page" ("id" text not null, "handle" text not null, "title_ro" text not null default \'\', "title_en" text not null default \'\', "content_ro" text not null default \'\', "content_en" text not null default \'\', "is_published" boolean not null default true, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "legal_page_pkey" primary key ("id"));');
    this.addSql('CREATE UNIQUE INDEX IF NOT EXISTS "IDX_legal_page_handle_unique" ON "legal_page" (handle) WHERE deleted_at IS NULL;');
    this.addSql('CREATE INDEX IF NOT EXISTS "IDX_legal_page_deleted_at" ON "legal_page" (deleted_at) WHERE deleted_at IS NULL;');
  }

  async down(): Promise<void> {
    this.addSql('drop table if exists "legal_page" cascade;');
  }

}
