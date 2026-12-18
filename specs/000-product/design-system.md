# Design system

Status: approved direction. Applies to the whole app. Source of truth for tokens is
`src/styles/tailwind.css` (`@theme`); this file explains the intent and the rules.

Decisions: keep and extend the existing neobrutalist identity of the coach. Light theme
only for now. Bottom tab navigation on mobile.

## 1. Principles
1. **Gym vocabulary, not software vocabulary.** Black outlines, hard offset shadows with no blur, flat loud colour. Yellow and black are loading plates, warning tape and machine guards.
2. **Two accents, one job each.**
   - Yellow: the measurement and the action you take.
   - Blue: the machine reporting on itself (status, progress, secondary emphasis).
   - Red: something is wrong or needs a decision (errors, warnings, a number that fell behind).
3. **No softness.** No rounded corners, no blur, no gradients, no translucent glass. Overlays are the only place opacity is allowed.
4. **Numbers are the product.** Numbers use the mono face with tabular figures. Labels are small, uppercase and bold.
5. **Motion answers an action.** A button moves under the press. Nothing animates on its own. Honour `prefers-reduced-motion`.
6. **Left-align data.** Centre only the masthead and hero blocks. Tables and readouts are left-aligned inside centred panels.
7. **One hand, at the gym.** Primary controls are at least 48px tall and reachable at the bottom of the screen.

## 2. Tokens
Defined once in `@theme` and used through Tailwind utilities (`bg-yellow`, `text-ink`, ...).

### Colour
| Token | Value | Role |
|---|---|---|
| `bone` | `#f2f0e8` | Page background, disabled fill, row separators |
| `paper` | `#fffdf5` | Panels, inputs, secondary buttons |
| `ink` | `#000000` | Text, borders, shadows, chart line |
| `ink-soft` | `#4a4a44` | Secondary text, notes, empty values |
| `yellow` | `#ffd600` | Primary action, key measurement, highlighted row |
| `blue` | `#2b4bf2` | Status, progress, secondary hover, data points, focus ring |
| `red` | `#ff3b30` | Alerts, confirmations that need attention, a drop versus the best |

The default Tailwind palette is removed (`--color-*: initial`), so only these exist.
Red is a background for messages. Red text is only for a single numeric emphasis.
Colour never carries meaning alone and never judges progress: a weight change is shown in ink, because losing or gaining can each be the goal.

### Typography
| Token | Face | Use |
|---|---|---|
| `font-display` | Archivo Black | Page titles, empty-state headings, always uppercase |
| `font-ui` | Archivo (400, 600, 700) | Everything else |
| `font-num` | IBM Plex Mono (500, 600) | All numbers, dates in tables, units next to values |

| Style | Spec |
|---|---|
| Hero title | display, `clamp(44px, 11vw, 76px)`, line-height 0.92, tracking -0.03em, uppercase |
| Page title | display, 30px, uppercase |
| Section label | 13px, 700, uppercase, tracking 0.06em |
| Body | 16px / 1.5, 400 |
| Small | 14px, 600 for emphasis |
| Note | 12px / 1.4, `ink-soft` |
| Table header | 11px, 700, uppercase, tracking 0.06em |
| Readout number | mono, 17px (table) to 28px (headline value), 600, tabular figures |
| Button | 15px, 700, uppercase, tracking 0.02em |

### Spacing, borders, shadows
- Base step 8px. Tailwind's unit is 4px, so use multiples of two: `p-2` 8, `p-4` 16, `p-6` 24, `p-8` 32, `p-10` 40, `p-20` 80.
- Content column: max width 760px (`max-w-measure`), side padding 24px, top 40px, bottom 80px plus the nav height.
- Border: 3px solid ink (`border-3`). Thin 2px for tags and table headers. Hairline 1px `bone` for table rows.
- Shadow: `shadow-hard` 6px 6px 0 ink; `shadow-pressed` 2px 2px 0 ink. Below 560px the hard shadow becomes 4px 4px.
- Radius: none. The radius tokens are removed (`--radius-*: initial`) so `rounded-*` does not exist.

### Motion
- Press: 60ms, translate 4px 4px and swap to the pressed shadow.
- Meter fill: 120ms linear.
- Everything else is instant. Use `motion-reduce:` variants to switch both off.

### Focus
3px solid blue outline with 3px offset on `button`, `input`, `a`, `select`. Never remove it.

## 3. Components
Built once in `src/shared/ui` from Tailwind utilities. Features compose these and never use raw colours or borders.

| Component | Spec |
|---|---|
| **Button** | Variants `primary` (yellow), `secondary` (paper, hover blue with paper text), `danger` (red, for destructive confirmations). Border, hard shadow, uppercase. Min height 48px, full width on mobile inside forms. Pressed state moves it. Disabled: bone fill, `ink-soft` text, no shadow. |
| **Panel** | Paper background, 3px border, hard shadow. The container for every block of content. |
| **Tag** | Hard-edged 2px border, 11px uppercase bold. Variants: neutral (paper), blue (status such as "so far"), red (failed). |
| **Notice** | Red background, 3px border, pressed shadow, 14px semibold, left-aligned. Used for errors, plausibility warnings and storage problems. A second variant `info` is paper with a border. |
| **Field** | Label above (12px, bold, uppercase), input with paper background, 3px border, 48px height, mono for numeric fields, error shown as an inline red Notice under it. |
| **Segmented** | A row of secondary buttons sharing borders; the selected option is yellow. Used for ranges. |
| **DataTable** | Left-aligned, tabular figures, bottom border on the header, hairline rows, highlighted row in yellow, mono numeric columns, secondary columns hidden on narrow screens. |
| **Meter** | 18px bar, 3px border, 2px padding, blue fill. |
| **EmptyBlock** | A yellow block with a display heading and one 14px sentence saying what to do next. |
| **ConfirmDialog** | Centred Panel over an ink overlay (60% opacity), title, one sentence, `secondary` Cancel and `danger` or `primary` Confirm. Focus moves into it and returns on close. |
| **Nav** | Bottom tab bar below `sm` (640px): fixed, paper background, 3px top border, equal-width tabs, active tab yellow, safe-area padding. From `sm` up it becomes a horizontal bar at the top of the column. |

Optional accent: the rotated "pledge" tag (-1.2deg) is reserved for a single guarantee per screen, such as the privacy promise. Not used in forms or tables.

## 4. Charts
Recharts must be styled to match the coach's chart:
- Weekly average: ink line 4px, round joins, yellow area underneath, blue points with a 3px ink stroke.
- Daily entries: small points, paper fill, 2px ink stroke.
- Axes: 3px ink. Dashed 2px ink drop lines may mark highlights. Labels in mono 12px.
- Panel around the chart with title in section-label style and a 12px note underneath saying what the line is.
- Range selector (Segmented) above the chart.

## 5. Patterns for the weigh-in screens (reference for implementation)
- **Page:** masthead with the page title; form Panel; chart Panel; list of week Panels.
- **Form:** date and weight on one row on wide screens, stacked on mobile; one primary Save button.
- **Week Panel:** header row with the week range (mono) and a Tag "5 of 7 days"; headline average (mono 28px) and the change next to it, or "not enough data" in `ink-soft`; a Tag "so far" in blue for the current week; daily rows in a DataTable with gaps shown as an `ink-soft` dash; edit and delete as secondary buttons per row.
- **Confirmation:** one ConfirmDialog listing every reason (replace, large jump).
- **Empty state:** EmptyBlock plus the form.

## 6. Writing the UI (English)
- Short and direct. Sentence case in source; uppercase is applied by CSS where the style calls for it.
- Numbers always with units: `79.4 kg`, `-0.6 kg`. Dates as `18 Dec 2026`.
- Errors say what is wrong and how to fix it. Empty states say what to do next.
- No exclamation marks, no emoji, no blame.

## 7. Rules for code
- Tailwind utilities only in components. No inline styles. No arbitrary values (`w-[137px]`) except when a design token cannot express it, and then add the token.
- Variants live in components (a `variant` prop), not in copy-pasted class strings. Join classes with `clsx`.
- Do not use `@apply` outside the base layer.
- Never use raw hex values in components. Use tokens.
- The old `src/index.css` stays only for the coach screen until it is migrated; new code never reuses its class names (`.btn`, `.status`, `.notice`, `.chart`, ...).
- A living style guide at `/styleguide` (development only) renders every token and every component in every state. Update it with the component, in the same task.
