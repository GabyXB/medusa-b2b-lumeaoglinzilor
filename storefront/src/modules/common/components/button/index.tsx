import { clx, Button as MedusaButton } from "@medusajs/ui"
type ButtonProps = React.ComponentProps<typeof MedusaButton>

const Button = ({
  children,
  className: classNameProp,
  ...props
}: ButtonProps): React.ReactNode => {
  const variant = props.variant ?? "primary"

  const className = clx(classNameProp, {
    "!shadow-none !border !border-brass bg-transparent text-brass-deep hover:bg-brass-tint":
      variant === "secondary" && !props.disabled,
    "!shadow-none bg-brass text-white hover:bg-brass-deep":
      variant === "primary" && !props.disabled,
    "!shadow-none bg-transparent text-lamp-ink": variant === "transparent",
    "!shadow-none bg-lamp-raised text-lamp-muted": props.disabled,
  })

  return (
    <MedusaButton
      className={`!rounded-[2px] text-sm font-medium tracking-wide transition-colors duration-150 ${className}`}
      variant={variant}
      {...props}
    >
      {children}
    </MedusaButton>
  )
}

export default Button
