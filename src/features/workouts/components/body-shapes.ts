import type { Muscle } from '../domain/muscles'

/**
 * Our own drawing of a body, 200 × 432. Only the right half is written down;
 * the left one is its mirror. It shows where a muscle is, not its exact shape.
 */
export const BODY_WIDTH = 200
export const BODY_HEIGHT = 432

export type BodyView = 'front' | 'back'

export const HEAD = { cx: 100, cy: 30, rx: 17, ry: 22 }

export const BODY_HALF =
  'M99 48 L109 48 C109 60 110 65 115 68 C125 73 140 71 150 79 C159 87 161 100 162 112 C166 126 168 140 169 152 C176 170 182 190 184 208 C189 216 191 230 187 240 C183 246 176 244 174 237 C172 228 170 220 168 212 C160 196 150 178 146 158 C143 144 141 132 140 122 C139 140 134 156 131 172 C133 186 140 196 143 212 C147 244 141 282 133 310 C138 330 137 352 129 372 C125 386 122 398 122 408 C128 414 131 420 129 425 L107 425 C105 416 106 404 107 396 C105 376 103 350 105 330 C106 320 107 314 107 308 C103 284 100 252 99 226 Z'

/** Each muscle is drawn once, on the side where it is seen best. */
export const MUSCLE_SHAPES: Record<Muscle, { view: BodyView; half: string }> = {
  chest: {
    view: 'front',
    half: 'M101.5 84 C112 78 125 77 133 81 C137 91 138 104 132 112 C122 120 110 120 101.5 114 Z',
  },
  'front-delts': {
    view: 'front',
    half: 'M135 79 C142 76 147 80 148 88 C148 97 145 106 141 111 C139 101 139 90 135 79 Z',
  },
  'side-delts': {
    view: 'front',
    half: 'M148 80 C156 85 160 97 159.5 110 C157 115 152 115 147 112 C150 101 151 90 148 80 Z',
  },
  biceps: {
    view: 'front',
    half: 'M142.5 116 C148 114 156 115 160 118 C164 129 165 140 165 149 C160 153 152 152 149 147 C145 137 143 126 142.5 116 Z',
  },
  forearms: {
    view: 'front',
    half: 'M150 154 C155 157 162 157 167 154 C174 170 179 188 181 206 C178 210 174 211 171 209 C162 193 153 174 150 154 Z',
  },
  abs: {
    view: 'front',
    half: 'M101.5 120 C109 124 117 124 124 121 C126 140 122 158 121 172 C120 186 112 202 101.5 212 Z',
  },
  quads: {
    view: 'front',
    half: 'M120 214 C126 205 135 204 139 213 C143 244 138 280 130 304 C124 309 115 308 110 303 C111 290 115 276 117 260 C119 243 120 229 120 214 Z',
  },
  adductors: {
    view: 'front',
    half: 'M102 220 C108 214 114 210 117 212 C118 232 116 256 109 286 C104 268 102 244 102 220 Z',
  },
  'rear-delts': {
    view: 'back',
    half: 'M137 78 C150 77 159 92 159.5 110 C156 115 149 115 144 111 C143 101 140 92 133 86 Z',
  },
  'upper-back': {
    view: 'back',
    half: 'M101.5 58 C105 68 115 74 133 78 C132 82 131 85 130 89 C137 94 140 101 140 107 C128 108 113 118 101.5 134 Z',
  },
  triceps: {
    view: 'back',
    half: 'M142.5 116 C148 114 156 115 160 118 C164 129 165 140 165 149 C160 153 152 152 149 147 C145 137 143 126 142.5 116 Z',
  },
  lats: {
    view: 'back',
    half: 'M138 111 C138 128 135 146 129 164 C119 162 108 154 101.5 143 C110 125 124 113 138 111 Z',
  },
  'lower-back': {
    view: 'back',
    half: 'M101.5 149 C108 159 118 166 129 169 C129 176 131 183 134 190 C122 188 110 190 101.5 196 Z',
  },
  glutes: {
    view: 'back',
    half: 'M101.5 201 C111 194 126 192 136 195 C143 208 143 224 139 236 C128 245 111 244 101.5 236 Z',
  },
  hamstrings: {
    view: 'back',
    half: 'M102.5 243 C113 249 128 249 140 242 C142 264 137 288 130 305 C124 300 115 300 109 304 C105 288 103 266 102.5 243 Z',
  },
  calves: {
    view: 'back',
    half: 'M108 319 C115 312 126 312 132 318 C136 334 134 352 126 370 C121 376 114 376 110 370 C106 353 105 335 108 319 Z',
  },
}
