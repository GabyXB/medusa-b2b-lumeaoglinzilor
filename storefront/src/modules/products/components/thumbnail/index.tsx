import { clx } from "@medusajs/ui"
import Image from "next/image"
import React from "react"

import PlaceholderImage from "@/modules/common/icons/placeholder-image"

type ThumbnailProps = {
  thumbnail?: string | null
  // TODO: Fix image typings
  images?: any[] | null
  size?: "small" | "medium" | "large" | "full" | "square"
  isFeatured?: boolean
  className?: string
  type?: "preview" | "full"
  /** Describe the image for SEO / a11y. Leave unset when the thumbnail is
   *  decorative (e.g. a product title is already shown next to it). */
  alt?: string
  "data-testid"?: string
}

const Thumbnail: React.FC<ThumbnailProps> = ({
  thumbnail,
  images,
  size = "small",
  isFeatured,
  className,
  alt,
  "data-testid": dataTestid,
  type,
}) => {
  const initialImage = thumbnail || images?.[0]?.url

  return (
    <div
      className={clx(
        "relative w-full overflow-hidden border border-lamp-line rounded-[2px]",
        className,
        {
          "aspect-[11/14]": isFeatured,
          "aspect-[9/16]": !isFeatured && size !== "square",
          "aspect-[1/1]": size === "square",
          "w-[180px]": size === "small",
          "w-[290px]": size === "medium",
          "w-[440px]": size === "large",
          "w-full": size === "full",
        }
      )}
      data-testid={dataTestid}
    >
      <ImageOrPlaceholder
        image={initialImage}
        size={size}
        type={type}
        alt={alt}
      />
    </div>
  )
}

// Rendered widths per `size` (see the wrapper's class map): small 180px,
// medium 290px, large 440px, everything else fills its column. `square` is used
// in fixed-width contexts too, so treat the non-fixed case as "up to viewport".
const SIZES =
  "(min-width: 768px) 440px, (max-width: 767px) 50vw, 290px"

const ImageOrPlaceholder = ({
  image,
  size,
  type,
  alt,
}: Pick<ThumbnailProps, "size" | "type" | "alt"> & {
  image?: string
}) => {
  return image ? (
    <Image
      src={image}
      alt={alt || ""}
      className={clx("absolute inset-0 object-contain", {
        "p-4": type === "full",
        "p-2": type === "preview",
      })}
      draggable={false}
      quality={50}
      sizes={SIZES}
      fill
    />
  ) : (
    <div className="w-full h-full absolute inset-0 flex items-center justify-center">
      <PlaceholderImage size={size === "small" ? 16 : 24} />
    </div>
  )
}

export default Thumbnail
