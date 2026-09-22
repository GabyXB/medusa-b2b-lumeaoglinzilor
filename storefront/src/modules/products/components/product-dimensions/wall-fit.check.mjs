// Run: node wall-fit.check.mjs  (Node 22.6+ strips the .ts types itself)
import assert from "node:assert/strict"
import { placeMirror } from "./wall-fit.ts"

// hung mirror, centred: 60x90 on a 300x250 wall, hung 110 above floor
assert.deepEqual(placeMirror(60, 90, 300, 250, 0.5, 110), {
  x: 120,
  bottom: 110,
  fits: true,
})

// floor mirror (>=140 tall) always stands on the floor
assert.equal(placeMirror(50, 170, 300, 250, 0.5, 110).bottom, 0)

// hung height is capped so the top never leaves the wall: 90 tall, 150 wall
assert.equal(placeMirror(60, 90, 300, 150, 0.5, 110).bottom, 60)

// off-centre placement stays inside the wall
assert.equal(placeMirror(60, 90, 300, 250, 0.05, 110).x, 0)
assert.equal(placeMirror(60, 90, 300, 250, 0.99, 110).x, 240)

// wider or taller than the wall -> does not fit (stricter constraint loses)
assert.equal(placeMirror(320, 90, 300, 250, 0.5, 110).fits, false)
assert.equal(placeMirror(60, 260, 300, 250, 0.5, 110).fits, false)

console.log("wall-fit ok")
