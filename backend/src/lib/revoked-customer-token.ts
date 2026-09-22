export const REVOKED_CUSTOMER_TOKEN_CACHE_PREFIX = "revoked-customer-auth:";

// Trebuie sa acopere durata maxima de viata a unui JWT customer deja emis.
// Medusa foloseste implicit `http.jwtExpiresIn = "1d"` (nesuprascris in
// medusa-config.ts) - daca se schimba acolo, schimba si aici.
export const REVOKED_CUSTOMER_TOKEN_TTL_SECONDS = 60 * 60 * 24;
