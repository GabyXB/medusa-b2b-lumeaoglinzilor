/** A brass rule with a centred diamond — a quiet section break in the Vitrina world. */
const OrnamentDivider = ({ className = "" }: { className?: string }) => (
  <div className={`ornament-divider ${className}`} aria-hidden="true">
    <svg width="14" height="14" viewBox="0 0 14 14" className="shrink-0">
      <rect
        x="7"
        y="0.5"
        width="9"
        height="9"
        transform="rotate(45 7 0.5)"
        fill="none"
        stroke="currentColor"
      />
      <circle cx="7" cy="7" r="1.4" fill="currentColor" />
    </svg>
  </div>
)

export default OrnamentDivider
