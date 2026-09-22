const createNextIntlPlugin = require("next-intl/plugin")
const checkEnvVariables = require("./check-env-variables")

checkEnvVariables()

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts")

const mediaHost = process.env.NEXT_PUBLIC_MEDIA_HOSTNAME || process.env.NEXT_PUBLIC_MINIO_ENDPOINT
const mediaHostHasScheme = mediaHost ? /^https?:\/\//.test(mediaHost) : false
const mediaUrl = mediaHost ? new URL(mediaHostHasScheme ? mediaHost : `https://${mediaHost}`) : null

const isProd = process.env.NODE_ENV === "production"

// Switch local/domain (APP_MODE in .env.local) - valorile explicite NEXT_PUBLIC_*
// (daca sunt setate necomentate) au prioritate; altfel se calculeaza din switch,
// ca sa nu trebuiasca editate manual la fiecare comutare dev local <-> domeniu.
const APP_MODE = process.env.APP_MODE === "domain" ? "domain" : "local"
const computedBackendUrl =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  (APP_MODE === "domain" ? "https://api.lumeaoglinzilor.com" : "http://localhost:9000")
const computedBaseUrl =
  process.env.NEXT_PUBLIC_BASE_URL ||
  (APP_MODE === "domain" ? "https://www.lumeaoglinzilor.com" : "http://localhost:8000")
process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL = computedBackendUrl
process.env.NEXT_PUBLIC_BASE_URL = computedBaseUrl

// A.1 (planificare_2.md): directivele CSP se construiesc din originile reale
// configurate prin env (backend + analytics), nu sunt hardcodate - functioneaza
// identic in dev (localhost) si productie (domeniul real), fara sa fie nevoie
// sa se editeze fisierul cand se schimba domeniul.
const originOf = (url) => {
  try {
    return new URL(url).origin
  } catch {
    return ""
  }
}
const backendOrigin = originOf(process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000")
const analyticsOrigin = process.env.NEXT_PUBLIC_UMAMI_SRC ? originOf(process.env.NEXT_PUBLIC_UMAMI_SRC) : ""

// Report-Only intai (A.1): nu blocheaza nimic, doar raporteaza la /api/csp-report
// (loghează în consolă). Dupa ~1 saptamana de observat violari reale pe domeniul
// de productie, se elimina 'unsafe-inline' unde se poate si se trece pe
// enforce (Content-Security-Policy) - vezi E.4.
const cspReportOnly = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${analyticsOrigin}`.trim(),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  `connect-src 'self' ${backendOrigin} ${analyticsOrigin}`.trim(),
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "report-uri /api/csp-report",
]
  .filter(Boolean)
  .join("; ")

// Security headers (securitate §6.1, bug B6). CSP se adauga separat, in
// Report-Only intai (§6.1 / planificare.md Faza 2.4).
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "Content-Security-Policy-Report-Only", value: cspReportOnly },
  // HSTS doar in productie — in dev storefront-ul e pe http://localhost.
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  typescript: { ignoreBuildErrors: true },
  env: {
    NEXT_PUBLIC_MEDUSA_BACKEND_URL: computedBackendUrl,
    NEXT_PUBLIC_BASE_URL: computedBaseUrl,
  },
  // Logarea fiecărui fetch server-side (cu URL complet) e utilă doar în development.
  // În producție umple log-urile și poate expune parametri sensibili din query.
  ...(isProd ? {} : { logging: { fetches: { fullUrl: true } } }),
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ]
  },
  images: {
    minimumCacheTTL: 60 * 60 * 24 * 7,
    qualities: [50, 75, 100],
    remotePatterns: [
      // Dev: imagini servite direct de backend-ul local (STORAGE_DRIVER=local).
      { protocol: "http", hostname: "localhost" },
      // Imaginile din seed-ul de catalog Medusa (inca folosite pana la inlocuire).
      { protocol: "https", hostname: "medusa-public-images.s3.eu-west-1.amazonaws.com" },
      // Host-ul de media configurat (bucket propriu / proxy), daca exista.
      ...(mediaUrl ? (mediaHostHasScheme ? [mediaUrl.protocol.replace(":", "")] : ["https", "http"]).map((protocol) => ({
        protocol,
        hostname: mediaUrl.hostname,
        ...(mediaUrl.port ? { port: mediaUrl.port } : {}),
      })) : []),
    ],
  },
}

module.exports = withNextIntl(nextConfig)
