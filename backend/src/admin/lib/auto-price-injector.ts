import { toast } from "@medusajs/ui";
import { useEffect } from "react";
import { sdk } from "./client";

/**
 * Task 12 (task_2026-09-09/01) — buton „preț automat" injectat în bara grilei
 * de prețuri per variantă.
 *
 * De ce injecție DOM și nu un widget normal: Medusa 2.17.2 nu expune nicio zonă
 * de widget în interiorul wizard-ului de creare produs sau al grilei de prețuri
 * („DataGrid"). Butonul trebuie să apară lângă câmpurile de preț și să meargă
 * ÎNAINTE de salvarea produsului, deci se montează dintr-un widget `topbar`
 * (mereu prezent) care manipulează DOM-ul grilei native.
 *
 * Fragil prin natură (depinde de structura internă a grilei). Puncte de sprijin
 * stabile verificate în `@medusajs/dashboard` 2.17.2:
 *  - fiecare celulă de preț = un <input> cu `data-field="variants.<i>.prices.<cod>"`
 *    (cod = `ron`/`eur`/`usd` pentru monede, `reg_...` pentru regiuni);
 *  - celula comite în react-hook-form la `blur`;
 *  - bara grilei = `div.bg-ui-bg-base.flex.items-center.justify-between.border-b.p-4`,
 *    cu butonul „View" (config coloane) în primul grup din stânga.
 * Vezi `documentatie/16-buton-pret-automat-inline.md` pentru checklist-ul de
 * upgrade și planul B.
 */

const CURRENCIES = ["ron", "eur", "usd"] as const;
type Currency = (typeof CURRENCIES)[number];

const BTN_MARKER = "data-auto-price-btn";
const PRICE_FIELD_RE = /^variants\.(\d+)\.prices\.(ron|eur|usd)$/;

function isPriceGridRoute(pathname: string): boolean {
  return (
    pathname.endsWith("/products/create") ||
    // grila de prețuri: toate variantele (`/products/:id/prices`) SAU o singură
    // variantă (`/products/:id/variants/:variantId/prices`)
    /\/products\/[^/]+(\/variants\/[^/]+)?\/prices\/?$/.test(pathname)
  );
}

/** Setează valoarea unui <input> așa încât React (+ react-currency-input-field) s-o preia. */
function setInputValue(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value"
  )?.set;
  input.focus();
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  // blur => celula comite `localValue` în react-hook-form.
  input.blur();
}

type VariantRow = Partial<Record<Currency, HTMLInputElement>>;

function collectRows(): Map<string, VariantRow> {
  const rows = new Map<string, VariantRow>();
  const inputs = document.querySelectorAll<HTMLInputElement>("input[data-field]");
  for (const el of Array.from(inputs)) {
    const field = el.getAttribute("data-field") ?? "";
    const m = field.match(PRICE_FIELD_RE);
    if (!m) {
      continue;
    }
    const [, idx, cur] = m;
    const row = rows.get(idx) ?? {};
    row[cur as Currency] = el;
    rows.set(idx, row);
  }
  return rows;
}

function parseAmount(raw: string): number {
  // Config-ul grilei: separator zecimal „.", fără separator de mii.
  return parseFloat(raw.trim().replace(",", "."));
}

async function run(): Promise<void> {
  const rows = collectRows();
  if (rows.size === 0) {
    toast.error("Nu am găsit câmpuri de preț în grilă");
    return;
  }

  type Plan = {
    idx: string;
    source: Currency;
    amount: number;
    targets: { cur: Currency; input: HTMLInputElement }[];
  };

  const plans: Plan[] = [];

  for (const [idx, row] of Array.from(rows.entries())) {
    const present = CURRENCIES.filter((c) => row[c]);
    const filledCount = present.filter((c) => row[c]!.value.trim()).length;

    // Rând gol (nicio monedă completată) → nimic de făcut.
    if (filledCount === 0) {
      continue;
    }
    // Rând deja complet prețuit → lăsat neatins, fără popup.
    // (Ca să recalculezi un rând complet, ștergi întâi o celulă.)
    if (filledCount === present.length) {
      continue;
    }

    // Sursă = prima celulă completată (ordine RON → EUR → USD).
    const source = CURRENCIES.find((c) => row[c]?.value.trim());
    if (!source) {
      continue;
    }
    const amount = parseAmount(row[source]!.value);
    if (!isFinite(amount) || amount <= 0) {
      continue;
    }

    // Ținte = toate celelalte monede de pe rând (goale ȘI deja completate) —
    // butonul suprascrie, aliniază tot rândul la moneda sursă.
    const targets = CURRENCIES.filter((c) => c !== source).flatMap((c) => {
      const input = row[c];
      return input ? [{ cur: c, input }] : [];
    });
    if (targets.length === 0) {
      continue;
    }

    plans.push({ idx, source, amount, targets });
  }

  if (plans.length === 0) {
    toast.info("Nimic de completat", {
      description:
        "Completează prețul într-o monedă pe o variantă care nu e deja complet prețuită.",
    });
    return;
  }

  let filled = 0;
  for (const plan of plans) {
    let results: Record<Currency, number>;
    try {
      const res = await sdk.client.fetch<{ results: Record<Currency, number> }>(
        `/admin/fx-rate/convert?from=${plan.source}&amount=${plan.amount}`
      );
      results = res.results;
    } catch (err) {
      // Extrage mesajul real din răspunsul serverului (404/400/502).
      const anyErr = err as {
        message?: string;
        status?: number;
        response?: { data?: { message?: string } };
      };
      const serverMsg =
        anyErr?.response?.data?.message ?? anyErr?.message ?? "eroare necunoscută";
      // eslint-disable-next-line no-console
      console.error("[auto-price] /admin/fx-rate/convert a eșuat:", err);
      toast.error("Nu am putut obține cursul BNR", {
        description:
          serverMsg +
          (anyErr?.status === 404
            ? " (ruta nu e încărcată — repornește backend-ul)"
            : ""),
      });
      return;
    }

    for (const t of plan.targets) {
      const val = results[t.cur];
      if (val == null) {
        continue;
      }
      setInputValue(t.input, String(val));
      filled++;
      // lasă grila să proceseze fiecare celulă
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  if (filled === 0) {
    toast.info("Nimic de completat", {
      description: "Nu am putut scrie nicio valoare.",
    });
    return;
  }

  toast.success("Prețuri calculate automat", {
    description: `${filled} ${
      filled === 1 ? "preț scris" : "prețuri scrise"
    } pe ${plans.length} ${plans.length === 1 ? "variantă" : "variante"}.`,
  });
}

function injectButton(): void {
  // Doar dacă în pagină chiar există o grilă de prețuri.
  if (!document.querySelector('input[data-field*=".prices."]')) {
    return;
  }

  const toolbars = document.querySelectorAll<HTMLElement>(
    "div.bg-ui-bg-base.flex.items-center.justify-between.border-b.p-4"
  );

  for (const toolbar of Array.from(toolbars)) {
    if (toolbar.querySelector(`[${BTN_MARKER}]`)) {
      continue;
    }
    // primul grup din stânga (conține butonul „View")
    const leftGroup =
      toolbar.querySelector<HTMLElement>(":scope > div.flex.items-center.gap-x-2") ??
      (toolbar.firstElementChild as HTMLElement | null);
    if (!leftGroup) {
      continue;
    }

    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute(BTN_MARKER, "1");
    btn.textContent = "⇄ Preț automat";

    // Împrumută stilul unui buton existent din bară ca să arate nativ.
    const sibling = toolbar.querySelector("button");
    if (sibling) {
      btn.className = sibling.className;
    } else {
      btn.style.cssText =
        "font-size:13px;padding:4px 8px;border:1px solid var(--border-base,#e5e7eb);border-radius:6px;background:transparent;cursor:pointer;";
    }

    btn.addEventListener("click", () => {
      btn.disabled = true;
      run().finally(() => {
        btn.disabled = false;
      });
    });

    leftGroup.appendChild(btn);
  }
}

export function useAutoPriceInjector(): void {
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (isPriceGridRoute(window.location.pathname)) {
        try {
          injectButton();
        } catch {
          /* structura grilei s-a schimbat - vezi documentatie/16 */
        }
      }
    };
    const obs = new MutationObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    });
    obs.observe(document.body, { childList: true, subtree: true });
    tick();
    return () => {
      obs.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
}
