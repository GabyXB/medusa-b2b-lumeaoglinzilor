/**
 * Site-wide branding config, kept out of components so it's a one-place edit
 * instead of a repo-wide find/replace. Set NEXT_PUBLIC_STORE_NAME once a real
 * store name is picked - "Store" below is a placeholder, not a default brand.
 */
export const STORE_NAME = process.env.NEXT_PUBLIC_STORE_NAME || "Store"
