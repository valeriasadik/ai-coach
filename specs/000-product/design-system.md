# Design system

Status: approved direction (2026-12-20), replaces the neobrutalist system.
Source of truth for values: `src/styles/tailwind.css` (`@theme` plus the dark theme block).
Mockups the direction was chosen from: the "AI Coach mockups" design canvas.

Direction: **calm trend** as the base, a **dark gym mode** for the coach, and a
**non-judgemental tone** everywhere. References studied: MacroFactor and Weight Diary
(trend over daily noise), Hevy and Strong (gym-first dark UI), Oura and Kind Scale
(warm, reassuring, no good or bad days).

## 1. Principles
1. **The trend is the hero, not today's number.** Daily values are small and pale; weekly averages and changes carry the weight.
2. **One focus number per card.** Each card answers one question in one big number, with one line of context.
3. **Data is never a judgement.** No green for "good", no red for "bad". Losing or gaining can each be the goal. Changes are shown in ink with their sign.
4. **Calm surfaces.** Warm off-white ground, white cards, no borders around cards, no shadows except on sheets and dialogs. Soft corners.
5. **One accent with one job.** Teal marks what you can act on and the trend line. Nothing else competes with it.
6. **Readable one-handed at the gym.** Controls at least 44 px, primary actions at least 48 px, main actions reachable from the bottom of the screen.
7. **Red only for real problems.** Validation errors, failed saves and destructive confirmations. Never for a measurement.

## 2. Tokens
Used through Tailwind utilities (`bg-ground`, `text-ink-soft`, `rounded-card`…). Components never use raw colours.

### Colour

| Token | Light | Dark (`.theme-dark`) | Role |
|---|---|---|---|
| `ground` | `#F6F4EF` | `#101114` | Page background |
| `surface` | `#FFFFFF` | `#1B1D21` | Cards, sheets, inputs |
| `ink` | `#1D1D1B` | `#EDEBE6` | Text and numbers |
| `ink-soft` | `#5E5C57` | `#A3A19B` | Secondary text, labels |
| `line` | `#E6E2DA` | `#2C2F34` | Dividers, input borders, segmented track |
| `accent` | `#1F6F6B` | `#5FC9BF` | Primary action, trend line, active tab |
| `accent-soft` | `#DCEBE8` | `#1E3532` | Area under the trend, tips, highlighted info |
| `on-accent` | `#FFFFFF` | `#0E1F1D` | Text on `accent` |
| `dot` | `#9DAEAB` | `#5E6B69` | Daily points on charts |
| `danger` | `#B3261E` | `#FF8A80` | Error text, destructive buttons |
| `danger-soft` | `#FBE9E7` | `#3A1F1D` | Error notices |

All text pairs meet WCAG AA (4.5:1) on `ground` and `surface` in both themes.
The light theme is the default. The coach screen uses `.theme-dark`; a global theme switch is a later task.

### Type
One family, **Inter**, loaded from Google Fonts. Numbers always use tabular figures (`tabular-nums`).

| Style | Size / weight |
|---|---|
| Focus number | 48 px, 600, tracking −0.03em (`text-focus`) |
| Page title | 28 px, 700, tracking −0.02em (`text-title`) |
| Section title | 17 px, 600 (`text-section`) |
| Body | 15–16 px, 400–500 |
| Label | 13 px, 500, `ink-soft` (`text-label`) |
| Caption | 12 px, `ink-soft` |

### Shape and space
- Radius: `rounded-card` 20 px (cards), `rounded-control` 14 px (inputs, buttons), `rounded-sheet` 28 px (top of sheets), `rounded-full` (pills, tabs).
- Spacing on a 4 px grid; page side padding 24 px on phones; content column max 760 px.
- Shadow: `shadow-sheet` only on sheets and dialogs.
- Motion: 150 ms ease-out for presses and sheets; none under `prefers-reduced-motion`.
- Focus ring: 2 px `accent` outline, 2 px offset, never removed.

## 3. Components (`src/shared/ui`)

| Component | Spec |
|---|---|
| **Button** | `primary`: accent fill, `on-accent` text. `secondary`: surface fill, line border. `danger`: danger fill, white text. Min height 48 px (44 compact), `rounded-control`, 15 px semibold, sentence case. |
| **Card** (`Panel`) | Surface, `rounded-card`, 20 px padding, no border. Optional section title and an action on the right. |
| **FocusStat** | Label, focus number with unit, one line of context. The top of most screens. |
| **Segmented** | Pill track in `line`; selected option is an `ink` pill with `surface` text. |
| **Field / Select** | Label above (13 px `ink-soft`), optional hint, 48 px control with `line` border and `rounded-control`; error as `danger` text under it, never only colour. |
| **Tag** | Small pill: neutral (`line`), accent (`accent-soft`). |
| **Notice** | `alert`: `danger-soft` with ink text. `info`: `accent-soft`. |
| **DataTable** | No outer border, hairline `line` rows, 12 px `ink-soft` headers, numbers right-aligned and tabular. |
| **Meter / bars** | 8 px rounded bar, `accent` on `line`. |
| **EmptyBlock** | Surface card, centred, a short title and one sentence on what to do next. |
| **Sheet** | Bottom sheet over a 40% ink scrim, `rounded-sheet` top corners, grabber, title and close action. Used for logging. Focus moves in and back; Escape and the scrim close it. |
| **ConfirmDialog** | Centred card over the scrim, Cancel focused first, `danger` confirm for destructive actions. |
| **Nav** | Phones: bottom tab bar with icon and label, active in `accent`. From 640 px: top bar. |

## 4. Charts
- Daily values: small `dot` circles, no line.
- Weekly averages / sessions: 3 px `accent` line, round joins, white-filled points with an `accent` ring, `accent-soft` area below.
- Grid: horizontal `line` rules only; no axis lines; 11–12 px `ink-soft` labels; values on the right.
- A legend under the chart names both series. Each chart has a text alternative.

## 5. Writing (English UI)
- Short, calm, factual. Sentence case everywhere, no shouting capitals.
- Numbers with units: `79.4 kg`, `−0.4 kg`, `78.5 cm`. Dates as `18 Dec 2026` or `Sun 20 Dec`.
- Changes describe direction, not merit: "−0.4 kg vs last week", "Slower", "Deepest". Never "great", "bad", "on track".
- Empty states say what to do next. Errors say what happened and how to fix it.

## 6. Rules for code
- Tailwind utilities with these tokens only; no raw hex in components (charts read `src/styles/chart-theme.ts`, which maps to the same CSS variables).
- No arbitrary values unless no token can express it; then add a token.
- Variants are props on the shared components; features compose them.
- `/styleguide` (development only) shows every token and component; update it with the component.
