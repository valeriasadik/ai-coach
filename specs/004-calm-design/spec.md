# 004 Calm design

Status: implemented (2026-12-20). Milestone: between M1 and M4.

## Goal
Replace the neobrutalist look with the calm direction chosen from the mockups, across
the whole app, so the product feels reassuring for body data and premium enough for a
portfolio.

## Scope
- New tokens and documentation: `../000-product/design-system.md`.
- Shared components restyled; new `Sheet` and `FocusStat` components.
- Weigh-ins: focus card for this week's average, trend chart restyled, recent weeks, logging and editing in a bottom sheet opened from a "Log" button.
- Measurements: next-session card, focus card for upper waist since start, trend, table and history restyled, logging in a sheet.
- Coach: rebuilt with the design system in the dark gym theme; the separate `index.css` is removed.
- No behaviour changes in the domain, data or hooks. Every acceptance criterion of specs 001 and 002 still holds.

## Out of scope
A global light/dark switch, app icon and splash, animation polish.

## Acceptance
1. Specs 001 and 002 criteria still pass (tests and browser walk-through).
2. No screen uses a colour, radius or font outside the tokens.
3. Colour never marks a change as good or bad; red appears only for errors and destructive actions.
4. Every screen checked at 390 px: nothing cut off or overlapping, controls at least 44 px.
5. The coach analyses a clip exactly as before (Valeria checks with her own clips).
