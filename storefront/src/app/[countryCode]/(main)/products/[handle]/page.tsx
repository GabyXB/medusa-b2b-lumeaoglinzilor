import { sdk } from "@/lib/config"
import { getAuthHeaders } from "@/lib/data/cookies"
import { getProductByHandle } from "@/lib/data/products"
import { getRegion, listRegions } from "@/lib/data/regions"
import { STORE_NAME } from "@/lib/site-config"
import { getBaseURL } from "@/lib/util/env"
import { getProductStock } from "@/lib/util/inventory"
import { jsonLdScript } from "@/lib/util/json-ld"
import { pageAlternates } from "@/lib/util/metadata"
import { getProductPrice } from "@/lib/util/get-product-price"
import ProductTemplate from "@/modules/products/templates"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const dynamicParams = true

type Props = {
  params: { countryCode: string; handle: string }
}

export async function generateStaticParams() {
  try {
    const countryCodes = await listRegions().then((regions) =>
      regions?.map((r) => r.countries?.map((c) => c.iso_2)).flat()
    )

    if (!countryCodes) {
      return []
    }

    const { products } = await sdk.store.product.list(
      { fields: "handle" },
      { next: { tags: ["products"] }, ...(await getAuthHeaders()) }
    )

    return countryCodes
      .map((countryCode) =>
        products.map((product) => ({
          countryCode,
          handle: product.handle,
        }))
      )
      .flat()
      .filter((param) => param.handle)
  } catch (error) {
    console.error(
      `Failed to generate static paths for product pages: ${
        error instanceof Error ? error.message : "Unknown error"
      }.`
    )
    return []
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const { handle } = params
  const region = await getRegion(params.countryCode)

  if (!region) {
    notFound()
  }

  const product = await getProductByHandle(handle, region.id)

  if (!product) {
    notFound()
  }

  const description = product.description || product.subtitle || product.title

  return {
    // Store name is appended by the root layout's title template.
    title: product.title,
    description,
    alternates: pageAlternates(params.countryCode, `/products/${handle}`),
    openGraph: {
      title: `${product.title} | ${STORE_NAME}`,
      description,
      images: product.thumbnail ? [product.thumbnail] : [],
    },
    twitter: {
      title: `${product.title} | ${STORE_NAME}`,
      description,
      ...(product.thumbnail ? { images: [product.thumbnail] } : {}),
    },
  }
}

export default async function ProductPage(props: Props) {
  const params = await props.params
  const region = await getRegion(params.countryCode)

  if (!region) {
    notFound()
  }

  const pricedProduct = await getProductByHandle(params.handle, region.id)
  if (!pricedProduct) {
    notFound()
  }

  const price = getProductPrice({ product: pricedProduct }).cheapestPrice
  const stock = getProductStock(pricedProduct)
  const productJsonLd = jsonLdScript({
    "@context": "https://schema.org",
    "@type": "Product",
    name: pricedProduct.title,
    description: pricedProduct.description || pricedProduct.subtitle || pricedProduct.title,
    image: pricedProduct.thumbnail ? [pricedProduct.thumbnail] : undefined,
    sku: pricedProduct.variants?.[0]?.sku || undefined,
    ...(price && {
      offers: {
        "@type": "Offer",
        url: `${getBaseURL()}/${params.countryCode}/products/${params.handle}`,
        priceCurrency: price.currency_code.toUpperCase(),
        price: price.calculated_price_number,
        availability: stock.anyInStock
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      },
    }),
  })

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: productJsonLd }}
      />
      <ProductTemplate
        product={pricedProduct}
        region={region}
        countryCode={params.countryCode}
      />
    </>
  )
}
