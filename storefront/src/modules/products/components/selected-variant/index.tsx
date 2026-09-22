"use client"

import { createContext, useContext, useState } from "react"

// Carries the variant chosen in ProductActions to ProductDimensions, which sit
// in different branches of the PDP. Without a provider it degrades to "none".
type Ctx = { variantId: string | null; setVariantId: (id: string | null) => void }

const SelectedVariantContext = createContext<Ctx>({
  variantId: null,
  setVariantId: () => {},
})

export const SelectedVariantProvider = ({
  children,
}: {
  children: React.ReactNode
}) => {
  const [variantId, setVariantId] = useState<string | null>(null)
  return (
    <SelectedVariantContext.Provider value={{ variantId, setVariantId }}>
      {children}
    </SelectedVariantContext.Provider>
  )
}

export const useSelectedVariant = () => useContext(SelectedVariantContext)
