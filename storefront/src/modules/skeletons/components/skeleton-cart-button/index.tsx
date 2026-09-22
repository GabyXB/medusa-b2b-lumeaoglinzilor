import ShoppingBag from "@/modules/common/icons/shopping-bag"

export default function SkeletonCartButton() {
  return (
    <button className="transition-fg relative inline-flex w-fit items-center justify-center overflow-hidden outline-none txt-compact-small-plus gap-x-1.5 px-3 py-1.5 rounded-[2px] hover:bg-street-800">
      <ShoppingBag />
      <span className="text-sm font-normal hidden small:inline-block">
        Cart
      </span>
      <div className="bg-brass text-white text-xs px-1.5 py-px rounded-full">
        0
      </div>
    </button>
  )
}
