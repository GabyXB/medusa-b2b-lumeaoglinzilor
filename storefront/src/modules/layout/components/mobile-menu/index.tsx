import { listCategories } from "@/lib/data/categories"
import MobileMenu from "./mobile-menu"

/**
 * Server wrapper: the mega-menu is desktop-only (hover-driven, `hidden
 * small:flex`), so touch/mobile viewports get this drawer instead. Categories
 * are fetched server-side, same as `MegaMenuWrapper`.
 */
export async function MobileMenuWrapper() {
  const categories = await listCategories().catch(() => [])

  return <MobileMenu categories={categories} />
}

export default MobileMenuWrapper
