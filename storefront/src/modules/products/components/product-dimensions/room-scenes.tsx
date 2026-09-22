import type { ReactNode } from "react"
import type { Placement } from "./wall-fit"

// The "see it on your wall" scene. Everything is drawn in cm on a FIXED frame,
// so the px-per-cm never changes: moving a slider moves the wall's edges (and
// the ceiling), it never zooms the furniture. Inside a room, y is measured UP
// from the floor (the room group is flipped); cotes are drawn unflipped.

export const FRAME_W = 620
export const FRAME_H = 396
const FLOOR_Y = 340 // floor line, from the top of the frame

const INK = "#2a323a"
const WHITE = "#fffdf7"
const WOOD = "#d2b988"
const WOOD_D = "#9b7a45"
const BRASS = "#b6893f"
const BRASS_D = "#8a6222"
const SAGE = "#8fa08a"
const COTE = "#9aa7ac"

const line = {
  stroke: BRASS_D,
  strokeWidth: 1.2,
  vectorEffect: "non-scaling-stroke" as const,
}

type SceneProps = { w: number; h: number }

const Bathroom = ({ w }: SceneProps) => {
  const c = w / 2
  const tiles: ReactNode[] = []
  for (let x = 0; x <= w; x += 30)
    tiles.push(<line key={`v${x}`} x1={x} y1={8} x2={x} y2={150} />)
  for (let y = 8; y <= 150; y += 30)
    tiles.push(<line key={`h${y}`} x1={0} y1={y} x2={w} y2={y} />)
  return (
    <>
      {/* tiled splash zone */}
      <g stroke="#b3c4c1" strokeWidth={0.7} vectorEffect="non-scaling-stroke">
        {tiles}
      </g>
      <g filter="url(#pw-shadow)">
        {/* vanity */}
        <rect x={c - 48} y={8} width={96} height={72} fill={WOOD} {...line} />
        <line x1={c} y1={10} x2={c} y2={78} {...line} />
        <rect x={c - 9} y={40} width={3} height={12} fill={BRASS} />
        <rect x={c + 6} y={40} width={3} height={12} fill={BRASS} />
        <rect x={c - 52} y={80} width={104} height={5} fill={WHITE} {...line} />
      </g>
      {/* basin, tap, soap */}
      <ellipse cx={c} cy={85} rx={24} ry={3.5} fill="#ebe6d8" {...line} />
      <rect x={c - 1.5} y={85} width={3} height={13} fill={BRASS} />
      <rect x={c - 1.5} y={95} width={11} height={3} rx={1} fill={BRASS} />
      <rect x={c - 40} y={85} width={7} height={11} rx={2} fill={WHITE} {...line} />
      {/* towel on a rail */}
      <g filter="url(#pw-shadow)">
        <rect x={c + 66} y={106} width={38} height={2.5} fill={BRASS} />
        <rect x={c + 72} y={64} width={26} height={44} rx={3} fill={WHITE} {...line} />
      </g>
    </>
  )
}

const Bedroom = ({ w }: SceneProps) => {
  const c = w / 2
  const tufts: ReactNode[] = []
  for (let x = c - 84; x <= c + 84; x += 28)
    tufts.push(<line key={x} x1={x} y1={64} x2={x} y2={104} />)
  const stand = (x: number, lampX: number) => (
    <g key={x}>
      <circle cx={lampX} cy={80} r={40} fill="url(#pw-lamp)" />
      <g filter="url(#pw-shadow)">
        <rect x={x} y={8} width={42} height={46} fill={WOOD} {...line} />
        <line x1={x} y1={32} x2={x + 42} y2={32} {...line} />
        <circle cx={x + 21} cy={20} r={1.8} fill={BRASS} />
        <rect x={lampX - 2} y={54} width={4} height={16} fill={BRASS} />
        <polygon
          points={`${lampX - 13},70 ${lampX + 13},70 ${lampX + 9},90 ${lampX - 9},90`}
          fill="#f4e2b6"
          {...line}
        />
      </g>
    </g>
  )
  return (
    <>
      <g filter="url(#pw-shadow)">
        {/* upholstered headboard */}
        <rect x={c - 98} y={8} width={196} height={100} rx={8} fill="#c9b99c" {...line} />
        {/* frame, mattress, duvet, pillows */}
        <rect x={c - 96} y={8} width={192} height={28} fill={WOOD_D} {...line} />
        <rect x={c - 92} y={36} width={184} height={22} rx={4} fill={WHITE} {...line} />
        <rect x={c - 92} y={36} width={184} height={13} fill="#e8dcc3" {...line} />
        <rect x={c - 72} y={58} width={62} height={16} rx={7} fill={WHITE} {...line} />
        <rect x={c + 10} y={58} width={62} height={16} rx={7} fill={WHITE} {...line} />
      </g>
      <g stroke="#a8977a" strokeWidth={0.8} vectorEffect="non-scaling-stroke">
        {tufts}
      </g>
      {stand(c - 142, c - 121)}
      {stand(c + 100, c + 121)}
    </>
  )
}

const Dressing = ({ w, h }: SceneProps) => {
  const ww = Math.min(130, w * 0.34)
  const wh = Math.min(225, h - 10)
  return (
    <>
      <g filter="url(#pw-shadow)">
        {/* wardrobe: cornice, doors, handles, toe kick */}
        <rect x={0} y={8} width={ww} height={wh - 8} fill={WOOD} {...line} />
        <rect x={0} y={wh - 5} width={ww} height={5} fill={WOOD_D} {...line} />
        <line x1={ww / 2} y1={10} x2={ww / 2} y2={wh - 6} {...line} />
        <rect x={ww / 2 - 9} y={100} width={3} height={18} rx={1} fill={BRASS} />
        <rect x={ww / 2 + 6} y={100} width={3} height={18} rx={1} fill={BRASS} />
        {/* pouf */}
        <rect x={w * 0.74} y={8} width={42} height={34} rx={13} fill="#dccdae" {...line} />
      </g>
      {/* floor lamp */}
      <circle cx={w - 22} cy={158} r={46} fill="url(#pw-lamp)" />
      <g filter="url(#pw-shadow)">
        <rect x={w - 23} y={8} width={2} height={144} fill={BRASS} />
        <ellipse cx={w - 22} cy={8} rx={11} ry={2.5} fill={BRASS} />
        <polygon
          points={`${w - 36},150 ${w - 8},150 ${w - 13},176 ${w - 31},176`}
          fill="#f4e2b6"
          {...line}
        />
      </g>
    </>
  )
}

const Living = ({ w }: SceneProps) => {
  const cw = Math.min(w * 0.84, 240)
  const x0 = (w - cw) / 2
  const tv = Math.min(x0 + cw - 66, w * 0.72)
  return (
    <>
      <g filter="url(#pw-shadow)">
        {/* console on legs */}
        <rect x={x0} y={42} width={cw} height={8} fill={WOOD} {...line} />
        <rect x={x0 + 6} y={8} width={4} height={34} fill={WOOD_D} />
        <rect x={x0 + cw - 10} y={8} width={4} height={34} fill={WOOD_D} />
        {/* TV */}
        <rect x={tv - 12} y={50} width={24} height={4} fill={INK} />
        <rect x={tv - 56} y={54} width={112} height={64} rx={2} fill={INK} />
        {/* plant + books */}
        <rect x={x0 + 14} y={50} width={14} height={16} rx={2} fill={WHITE} {...line} />
        <rect x={x0 + 36} y={50} width={20} height={4} fill="#c9b99c" {...line} />
        <rect x={x0 + 38} y={54} width={16} height={4} fill={WOOD_D} {...line} />
      </g>
      <polygon
        points={`${tv - 50},58 ${tv - 10},58 ${tv - 34},114 ${tv - 50},114`}
        fill="#fff"
        opacity={0.07}
      />
      <ellipse cx={x0 + 21} cy={82} rx={8} ry={16} fill={SAGE} {...line} />
      <ellipse cx={x0 + 14} cy={76} rx={5} ry={11} fill={SAGE} {...line} />
    </>
  )
}

// hang = height of the mirror's bottom edge above the floor (a hung mirror);
// cx = where along the wall it is centred, so it avoids the room's big object.
export const ROOMS = [
  { id: "bath", labelKey: "roomBath", wall: "#d3ddda", light: "#e8efed", cx: 0.5, hang: 110, Scene: Bathroom },
  { id: "bedroom", labelKey: "roomBedroom", wall: "#e3d8c5", light: "#f2ebdd", cx: 0.5, hang: 115, Scene: Bedroom },
  { id: "dressing", labelKey: "roomDressing", wall: "#e0d8ca", light: "#efe9dd", cx: 0.58, hang: 100, Scene: Dressing },
  { id: "living", labelKey: "roomLiving", wall: "#e7dcc8", light: "#f4ecdb", cx: 0.3, hang: 90, Scene: Living },
] as const

// A 170 cm figure standing beside the wall, as a scale reference.
const Person = ({ x }: { x: number }) => (
  <g fill="#d9d2c1" opacity={0.9}>
    <ellipse cx={x} cy={158} rx={9.5} ry={11.5} />
    <rect x={x - 3.5} y={144} width={7} height={8} />
    <path
      d={`M ${x - 21} 142 Q ${x - 21} 147 ${x - 14} 147.5 L ${x + 14} 147.5 Q ${x + 21} 147 ${x + 21} 142 L ${x + 18} 94 L ${x - 18} 94 Z`}
    />
    <rect x={x - 26} y={96} width={6} height={48} rx={3} />
    <rect x={x + 20} y={96} width={6} height={48} rx={3} />
    <rect x={x - 16} y={3} width={14} height={94} rx={6} />
    <rect x={x + 2} y={3} width={14} height={94} rx={6} />
    <ellipse cx={x - 9} cy={2} rx={10} ry={3} />
    <ellipse cx={x + 9} cy={2} rx={10} ry={3} />
  </g>
)

const MirrorShape = ({
  curved,
  x,
  y,
  w,
  h,
  ...rest
}: {
  curved: boolean
  x: number
  y: number
  w: number
  h: number
} & React.SVGProps<SVGEllipseElement & SVGRectElement>) =>
  curved ? (
    <ellipse cx={x + w / 2} cy={y + h / 2} rx={w / 2} ry={h / 2} {...rest} />
  ) : (
    <rect x={x} y={y} width={w} height={h} rx={1.5} {...rest} />
  )

export const WallScene = ({
  roomId,
  wallW,
  wallH,
  mirrorW,
  mirrorH,
  curved,
  place,
  unit,
  label,
}: {
  roomId: (typeof ROOMS)[number]["id"]
  wallW: number
  wallH: number
  mirrorW: number
  mirrorH: number
  curved: boolean
  place: Placement
  unit: string
  label: string
}) => {
  const room = ROOMS.find((r) => r.id === roomId) ?? ROOMS[0]
  const x0 = (FRAME_W - wallW) / 2
  const g = { x: place.x, y: place.bottom, w: mirrorW, h: mirrorH, curved }

  return (
    <svg
      viewBox={`0 0 ${FRAME_W} ${FRAME_H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id="pw-wall" x1="0" y1="1" x2="0.4" y2="0">
          <stop offset="0" stopColor={room.wall} />
          <stop offset="1" stopColor={room.light} />
        </linearGradient>
        <linearGradient id="pw-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e2ecef" />
          <stop offset="1" stopColor="#b3c5cc" />
        </linearGradient>
        <radialGradient id="pw-lamp">
          <stop offset="0" stopColor="#f6dc9a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f6dc9a" stopOpacity="0" />
        </radialGradient>
        <filter id="pw-shadow" x="-15%" y="-15%" width="135%" height="135%">
          <feDropShadow dx={2} dy={-3} stdDeviation={2.6} floodColor="#3a2c14" floodOpacity={0.22} />
        </filter>
        <clipPath id="pw-wall-clip">
          <rect x={0} y={0} width={wallW} height={wallH} />
        </clipPath>
        <clipPath id="pw-mirror-clip">
          <MirrorShape {...g} />
        </clipPath>
      </defs>

      <g transform={`translate(${x0} ${FLOOR_Y})`}>
        {/* room, floor-up */}
        <g transform="scale(1 -1)">
          <g clipPath="url(#pw-wall-clip)">
            <rect width={wallW} height={wallH} fill="url(#pw-wall)" />
            {/* crown moulding: the ceiling you move with the slider */}
            <rect y={wallH - 6} width={wallW} height={6} fill="#b6893f" opacity={0.18} />
            <line x1={0} y1={wallH - 6} x2={wallW} y2={wallH - 6} stroke={BRASS_D} strokeWidth={1} opacity={0.5} vectorEffect="non-scaling-stroke" />
            {/* baseboard */}
            <rect width={wallW} height={8} fill="#f4eddd" />
            <line x1={0} y1={8} x2={wallW} y2={8} stroke={BRASS_D} strokeWidth={1} opacity={0.5} vectorEffect="non-scaling-stroke" />
            <room.Scene w={wallW} h={wallH} />
            {/* the mirror: frame, glass, glint */}
            <MirrorShape
              {...g}
              fill="url(#pw-glass)"
              stroke={BRASS_D}
              strokeWidth={3}
              vectorEffect="non-scaling-stroke"
              filter="url(#pw-shadow)"
            />
            <g clipPath="url(#pw-mirror-clip)" fill="#fff" opacity={0.3}>
              <polygon points={`${g.x + g.w * 0.05},${g.y} ${g.x + g.w * 0.32},${g.y} ${g.x + g.w * 0.95},${g.y + g.h} ${g.x + g.w * 0.68},${g.y + g.h}`} />
              <polygon points={`${g.x + g.w * 0.4},${g.y} ${g.x + g.w * 0.48},${g.y} ${g.x + g.w * 1.1},${g.y + g.h} ${g.x + g.w * 1.02},${g.y + g.h}`} />
            </g>
          </g>
          {/* floor edge */}
          <rect y={-14} width={wallW} height={14} fill="#cdbb98" />
          <line x1={0} y1={0} x2={wallW} y2={0} stroke={BRASS_D} strokeWidth={1} opacity={0.6} vectorEffect="non-scaling-stroke" />
          <Person x={-34} />
        </g>

        {/* cotes, unflipped */}
        <g stroke={COTE} strokeWidth={1} vectorEffect="non-scaling-stroke" fill="none">
          <line x1={0} y1={28} x2={wallW} y2={28} />
          <line x1={0} y1={22} x2={0} y2={34} />
          <line x1={wallW} y1={22} x2={wallW} y2={34} />
          <line x1={wallW + 18} y1={0} x2={wallW + 18} y2={-wallH} />
          <line x1={wallW + 12} y1={0} x2={wallW + 24} y2={0} />
          <line x1={wallW + 12} y1={-wallH} x2={wallW + 24} y2={-wallH} />
        </g>
        {/* on a phone the frame is ~0.5px/cm, so 15-unit text is unreadable; the sliders show the same values */}
        <g className="hidden md:inline" fill={COTE} fontSize={15} textAnchor="middle" style={{ fontVariantNumeric: "tabular-nums" }}>
          <text x={wallW / 2} y={50}>{wallW} {unit}</text>
          <text transform={`translate(${wallW + 40} ${-wallH / 2}) rotate(-90)`}>{wallH} {unit}</text>
        </g>
      </g>
    </svg>
  )
}
