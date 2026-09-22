import { MinusMini, PlusMini } from "@medusajs/icons"
import { IconButton, Input } from "@medusajs/ui"
import { useEffect, useState } from "react"

type BulkTableQuantityProps = {
  variantId: string
  onChange: (variantId: string, quantity: number) => void
  /** hard cap on the quantity (e.g. available stock); undefined = no cap */
  max?: number
  disabled?: boolean
}

const BulkTableQuantity = ({
  variantId,
  onChange,
  max,
  disabled,
}: BulkTableQuantityProps) => {
  const [quantity, setQuantity] = useState("0")
  const [shiftPressed, setShiftPressed] = useState(false)

  const clamp = (n: number) => {
    const lower = Math.max(n, 0)
    return typeof max === "number" ? Math.min(lower, Math.max(max, 0)) : lower
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = clamp(Number(e.target.value))
    setQuantity(q.toString())
    onChange(variantId, q)
  }

  const handleAdd = () => {
    const q = clamp(Number(quantity) + (shiftPressed ? 10 : 1))
    setQuantity(q.toString())
    onChange(variantId, q)
  }

  const handleSubtract = () => {
    const q = clamp(Number(quantity) - (shiftPressed ? 10 : 1))
    setQuantity(q.toString())
    onChange(variantId, q)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault()
      handleAdd()
    }

    if (e.key === "ArrowDown") {
      e.preventDefault()
      handleSubtract()
    }
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Shift") {
        setShiftPressed(true)
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Shift") {
        setShiftPressed(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("keyup", handleKeyUp)
    }
  }, [])

  return (
    <div className="flex flex-row justify-between gap-2 w-full">
      <IconButton
        onClick={() => handleSubtract()}
        className="rounded-[2px] hover:bg-lamp-line"
        variant="transparent"
        disabled={disabled}
      >
        <MinusMini />
      </IconButton>
      <Input
        value={quantity}
        onChange={(e) => handleChange(e)}
        onKeyDown={handleKeyDown}
        type="number"
        min={0}
        max={max}
        disabled={disabled}
        className="max-w-10 text-center items-center justify-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <IconButton
        onClick={() => handleAdd()}
        className="rounded-[2px] hover:bg-lamp-line"
        variant="transparent"
        disabled={disabled || (typeof max === "number" && Number(quantity) >= max)}
      >
        <PlusMini />
      </IconButton>
    </div>
  )
}

export default BulkTableQuantity
