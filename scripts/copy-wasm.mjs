// The MediaPipe WASM runtime is ~29 MB. It is a build artifact, not source,
// so it is gitignored and copied out of node_modules on every install.
import { cpSync, existsSync } from 'node:fs'

const from = 'node_modules/@mediapipe/tasks-vision/wasm'
const to = 'public/wasm'

if (!existsSync(from)) {
  console.warn(`[copy-wasm] ${from} not found - skipping`)
  process.exit(0)
}

cpSync(from, to, { recursive: true })
console.log(`[copy-wasm] ${from} -> ${to}`)
