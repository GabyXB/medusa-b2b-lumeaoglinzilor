import {
  InjectManager,
  MedusaContext,
  MedusaService,
} from "@medusajs/framework/utils";
import type { Context } from "@medusajs/framework/types";
import { Invoice } from "./models/invoice";
import { InvoiceCounter } from "./models/invoice-counter";

class InvoiceModuleService extends MedusaService({
  Invoice,
  InvoiceCounter,
}) {
  /**
   * Atomically reserve the next sequence number for a (series, year) pair.
   *
   * A single `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` is race-free: two
   * concurrent order.placed handlers each get a distinct number, with no gaps
   * (unless a later step fails and the workflow compensation runs — the number
   * is then burned, which is acceptable and expected for invoice series).
   */
  @InjectManager()
  async allocateNumber(
    series: string,
    year: number,
    @MedusaContext() sharedContext: Context = {}
  ): Promise<number> {
    const manager = sharedContext.manager as {
      execute: (sql: string, params?: unknown[]) => Promise<any>;
    };

    const id = `invctr_${series}_${year}`;
    const rows = await manager.execute(
      `insert into "invoice_counter" ("id", "series", "year", "last_seq", "created_at", "updated_at")
       values (?, ?, ?, 1, now(), now())
       on conflict ("series", "year")
       do update set
         "last_seq" = "invoice_counter"."last_seq" + 1,
         "updated_at" = now(),
         "deleted_at" = null
       returning "last_seq"`,
      [id, series, year]
    );

    const row = Array.isArray(rows) ? rows[0] : rows?.rows?.[0];
    return Number(row.last_seq);
  }
}

export default InvoiceModuleService;
