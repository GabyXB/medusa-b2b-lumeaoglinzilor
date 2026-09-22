// Where the mirror hangs on a wall. Everything is in cm, y measured up from the
// floor. The scene SVG uses the wall itself as its viewBox (0 0 wallW wallH), so
// drawing the mirror at its real size is already "true scale"; the stricter of
// the two wall constraints (width vs height) is applied by the SVG fitting the
// whole wall into its box.

// Taller than this reads as a floor mirror leaning on the wall, not a hung one.
export const FLOOR_STANDING_CM = 140

export type Placement = { x: number; bottom: number; fits: boolean }

export function placeMirror(
  mirrorW: number,
  mirrorH: number,
  wallW: number,
  wallH: number,
  centerFrac: number,
  hangBottom: number
): Placement {
  const bottom =
    mirrorH >= FLOOR_STANDING_CM
      ? 0
      : Math.min(hangBottom, Math.max(0, wallH - mirrorH))
  const x = Math.min(
    Math.max(wallW * centerFrac - mirrorW / 2, 0),
    Math.max(0, wallW - mirrorW)
  )
  return { x, bottom, fits: mirrorW <= wallW && mirrorH <= wallH }
}
