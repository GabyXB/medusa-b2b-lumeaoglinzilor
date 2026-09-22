import { QUOTE_MODULE } from "./src/modules/quote";
import { APPROVAL_MODULE } from "./src/modules/approval";
import { COMPANY_MODULE } from "./src/modules/company";
import { LEGAL_PAGE_MODULE } from "./src/modules/legal-page";
import { CONTACT_INFO_MODULE } from "./src/modules/contact-info";
import { INVOICE_MODULE } from "./src/modules/invoice";
import { FX_RATE_MODULE } from "./src/modules/fx-rate";
import { SEARCH_MODULE } from "./src/modules/search";
import { getFileStorageProviders } from "./src/lib/storage-config";
import { assertEnv } from "./src/lib/assert-env";
import { loadEnv, defineConfig, Modules } from "@medusajs/framework/utils";

loadEnv(process.env.NODE_ENV || "development", process.cwd());

// Fail-fast pe secrete / variabile critice (securitate §5.1, bug B1) — înainte
// de orice boot de server, migrare sau test.
assertEnv();

// Plasă de siguranță: fără REDIS_URL, event bus / cache / workflow engine rulează
// in-memory (vezi blocul `modules` de mai jos). În producție asta înseamnă că
// workflow-urile long-running (factură, email, AWB) se pierd la orice restart și
// memoria procesului crește necontrolat. Fallback-ul rămâne pentru `pnpm dev`.
if (!process.env.REDIS_URL && process.env.NODE_ENV === "production") {
  console.warn(
    "\n⚠️  REDIS_URL nesetat în producție — event bus, cache și workflow engine rulează in-memory.\n" +
      "   Workflow-urile (factură, email, AWB) se pierd la restart. Setează REDIS_URL (ex. redis://localhost:6379).\n"
  );
}

// Switch local/domain (APP_MODE în .env) — decide URL-ul de callback Google fără
// să trebuiască editat manual la fiecare comutare între dev local și domeniul live.
// GOOGLE_CALLBACK_URL explicit în .env are prioritate (override pentru cazuri speciale).
const GOOGLE_CALLBACK_URL =
  process.env.GOOGLE_CALLBACK_URL ||
  (process.env.APP_MODE === "domain"
    ? "https://www.lumeaoglinzilor.com/ro/auth/google/callback"
    : "http://localhost:8000/ro/auth/google/callback");

module.exports = defineConfig({
  admin: {
    vite: () => ({
      server: {
        allowedHosts: [
          "panel.lumeaoglinzilor.com",
          "api.lumeaoglinzilor.com",
          "analytics.lumeaoglinzilor.com",
        ],
      },
    }),
  },
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl: process.env.REDIS_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET!,
      cookieSecret: process.env.COOKIE_SECRET!,
      // Google OAuth e permis DOAR pentru clienți (storefront). Adminul (`user`)
      // se autentifică exclusiv cu email/parolă — fără această restricție, Medusa
      // expune orice provider tuturor actorilor, deci /auth/user/google ar fi activ
      // (login de admin prin Google, fără parolă). Vezi tasks/16 + securitate §5.9.
      authMethodsPerActor: {
        user: ["emailpass"],
        customer: ["emailpass", "google"],
      },
    },
  },
  modules: {
    [COMPANY_MODULE]: { resolve: "./modules/company" },
    [QUOTE_MODULE]: { resolve: "./modules/quote" },
    [APPROVAL_MODULE]: { resolve: "./modules/approval" },
    [LEGAL_PAGE_MODULE]: { resolve: "./modules/legal-page" },
    [CONTACT_INFO_MODULE]: { resolve: "./modules/contact-info" },
    [INVOICE_MODULE]: { resolve: "./modules/invoice" },
    [FX_RATE_MODULE]: { resolve: "./modules/fx-rate" },
    // Căutare produse (MeiliSearch, task 25). Se înregistrează DOAR dacă
    // MEILISEARCH_HOST + MEILISEARCH_API_KEY sunt setate — fără ele, storefront-ul
    // cade pe fallback-ul Postgres `q` (vezi ruta /store/search, Faza B).
    ...(process.env.MEILISEARCH_HOST && process.env.MEILISEARCH_API_KEY
      ? { [SEARCH_MODULE]: { resolve: "./modules/search" } }
      : {}),
    [Modules.FILE]: {
      resolve: "@medusajs/medusa/file",
      options: {
        providers: getFileStorageProviders(),
      },
    },
    [Modules.AUTH]: {
      resolve: "@medusajs/medusa/auth",
      options: {
        providers: [
          { resolve: "@medusajs/medusa/auth-emailpass", id: "emailpass" },
          // Google OAuth. Se înregistrează DOAR dacă `GOOGLE_CLIENT_ID` +
          // `GOOGLE_CLIENT_SECRET` sunt setate — fără ele, autentificarea rămâne
          // 100% pe emailpass (comportamentul anterior). Provider separat `google`,
          // nu atinge identitățile `emailpass`. Vezi ROLLBACK.md „task 10".
          ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
            ? [
                {
                  resolve: "@medusajs/medusa/auth-google",
                  id: "google",
                  options: {
                    clientId: process.env.GOOGLE_CLIENT_ID,
                    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
                    callbackUrl: GOOGLE_CALLBACK_URL,
                  },
                },
              ]
            : []),
        ],
        verification: {
          providers: [
            {
              resolve: "./src/modules/email-code-verification",
              id: "email-code",
              options: { ttl_seconds: 600 },
            },
          ],
        },
      },
    },
    [Modules.FULFILLMENT]: {
      resolve: "@medusajs/medusa/fulfillment",
      options: {
        providers: [
          { resolve: "@medusajs/medusa/fulfillment-manual", id: "manual" },
          { resolve: "./src/modules/colete-online", id: "colete-online" },
        ],
      },
    },
    // Fără provider extern (PayU eliminat, §62): modulul Payment auto-
    // înregistrează intern, necondiționat, provider-ul "system"/manual, cu
    // `id: "default"` hardcodat (confirmat în
    // @medusajs/payment/dist/loaders/providers.js — apelează
    // registrationFn(SystemPaymentProvider, ..., { id: "default" }) mereu,
    // în afara array-ului `options.providers`) — de-aia storefront-ul
    // verifică deja `pp_system_default` (nu `pp_system_system`) în
    // `constants.tsx`. E singura metodă de plată acum ("plată la ramburs").
    // O intrare explicită pt el aici ar fi eronată (nu există pachet separat
    // "@medusajs/medusa/payment-system" — a crăpat la boot la prima încercare).
    [Modules.PAYMENT]: {
      resolve: "@medusajs/medusa/payment",
      options: {
        providers: [],
      },
    },
    [Modules.NOTIFICATION]: {
      resolve: "@medusajs/medusa/notification",
      options: {
        providers: [
          {
            resolve: "./src/modules/smtp-notifications",
            id: "smtp",
            options: {
              channels: ["email"],
              host: process.env.SMTP_HOST,
              port: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587,
              secure: process.env.SMTP_SECURE === "true",
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASS,
              from: process.env.SMTP_FROM || process.env.SMTP_USER,
              fromName: process.env.SMTP_FROM_NAME,
            },
          },
        ],
      },
    },
    ...(process.env.REDIS_URL ? {
      [Modules.EVENT_BUS]: { resolve: "@medusajs/medusa/event-bus-redis", options: { redisUrl: process.env.REDIS_URL } },
      [Modules.CACHE]: { resolve: "@medusajs/medusa/cache-redis", options: { redisUrl: process.env.REDIS_URL } },
      [Modules.WORKFLOW_ENGINE]: { resolve: "@medusajs/medusa/workflow-engine-redis", options: { redis: { url: process.env.REDIS_URL } } },
    } : {
      [Modules.CACHE]: { resolve: "@medusajs/medusa/cache-inmemory" },
      [Modules.WORKFLOW_ENGINE]: { resolve: "@medusajs/medusa/workflow-engine-inmemory" },
    }),
  },
});
