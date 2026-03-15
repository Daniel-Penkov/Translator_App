# WCAG AA Compliance + Visual Polish — Design Spec

**Date:** 2026-03-14
**Target:** WCAG 2.1 Level AA
**Scope:** `components/Translator.tsx` + `app/page.tsx`

---

## Goal

Fix all 4 WCAG AA failures and 1 warning in the existing Translator UI while applying a visual redesign: Option B layout (card, explicit language labels, swap button) with a blue-family palette and a Dark Slate dark mode.

---

## WCAG Failures Being Fixed

| Criterion | Current Failure | Fix |
|---|---|---|
| 1.4.3 Contrast (text) | Character counter `text-gray-400` on white = 2.54:1 (needs 4.5:1) | Use `text-slate-700` (light) / `text-slate-300` (dark) — 10.35:1 and 9.85:1 respectively |
| 1.4.11 Non-text contrast | Focus ring `ring-blue-400` on white = 2.54:1 (needs 3:1) | Use `focus-visible:outline-blue-600 dark:focus-visible:outline-blue-300` — 5.17:1 light, 8.11:1 dark |
| 2.4.7 Focus visible | No focus styles on direction toggle or translate button | Add `focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-300` to all interactive elements |
| 1.3.1 / 3.3.2 | Textarea has no `<label>` — placeholder is not a substitute | Add visible `<label htmlFor="source-text">` "Text to translate" |
| 4.1.3 Status messages (warning) | No `aria-busy` during loading state | Add `aria-busy={loading}` to translate button |

---

## Visual Design

### Layout

Replace the current flat layout with an elevated card:
- Outer page: `bg-slate-100 dark:bg-slate-950`, centered, `pt-20 px-4`
- Card: `bg-white dark:bg-slate-800 rounded-2xl shadow-lg dark:shadow-2xl p-7`
- Max width: `max-w-lg` (32rem)

### Language Selector Row

Replace the single toggle pill with a row of three elements:
```
[ English (active tab) ]  [ ⇄ swap button ]  [ Spanish (inactive tab) ]
```

- **Active tab**: `bg-blue-100 text-blue-900 border-2 border-blue-700 font-bold rounded-lg px-4 py-1.5` — 8.49:1 ✓
- **Inactive tab**: `bg-slate-100 text-slate-600 border-2 border-slate-300 font-semibold rounded-lg px-4 py-1.5` — 6.92:1 ✓
- **Swap button**: circular, `bg-white dark:bg-slate-900 border-2 border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-300 w-9 h-9 rounded-full`
- **Dark active tab**: `bg-blue-900 text-blue-200 border-2 border-blue-400` — 7.29:1 ✓
- **Dark inactive tab**: `bg-slate-900 text-slate-300 border-2 border-slate-600` — 12.02:1 ✓

All three elements get focus ring: `focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-300`

When swapped, source/target languages flip and input clears (existing behaviour preserved).

### Textarea

- `id="source-text"` to pair with label
- Add `<label htmlFor="source-text">` — uppercase, small, bold, `text-blue-900 dark:text-blue-300`
- Add `aria-describedby="char-count"` to link the character counter
- Border: `border-2 border-blue-200 dark:border-slate-600`
- Background: `bg-slate-50 dark:bg-slate-900`
- Text: `text-slate-900 dark:text-slate-100`
- Focus: `focus:outline-none focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-300`
  - blue-600 on slate-50 = 5.17:1 ✓ (non-text, needs 3:1)

### Character Counter

- `id="char-count"` (referenced by textarea's `aria-describedby`)
- Light: `text-slate-700` = 10.35:1 on white ✓
- Dark: `text-slate-300` = 9.85:1 on slate-800 ✓

### Translate Button

- Light: `bg-blue-700 hover:bg-blue-800 text-white` — white on blue-700 = 6.7:1 ✓
- Dark: `bg-blue-600 hover:bg-blue-500 text-white` — white on blue-600 = 5.17:1 ✓
- Disabled: `opacity-50 cursor-not-allowed` (WCAG 1.4.3 explicitly exempts disabled controls)
- Add `aria-busy={loading}`
- Focus ring: `focus-visible:outline-3 focus-visible:outline-white focus-visible:outline-offset-2` — white on blue-700 = 6.7:1 ✓. Must NOT use `outline-blue-600` here — a same-hue ring on a blue button face yields only 1.3:1.

### Result Area

- Add `<div>` label "Translation" in same uppercase-small-bold style as textarea label
- Light: `bg-blue-50 border-2 border-blue-200 text-blue-900 rounded-xl p-3` — 10.36:1 ✓
- Dark: `bg-slate-900 border-2 border-blue-900 text-blue-200 rounded-xl p-3` — 12.56:1 ✓
- Keep existing `aria-live="polite"` and `lang` attribute

### Error Area

- Light: `bg-red-50 border-2 border-red-300 text-red-800` — 5.9:1 ✓
- Dark: `bg-red-950 border-2 border-red-800 text-red-300` — 8.51:1 ✓
- Replace `aria-live="polite"` with `role="alert"` alone — `role="alert"` implies `aria-live="assertive"` and is the standard pattern for errors. Having both conflicts across AT implementations.

### Dark Mode Implementation

Tailwind v4 `dark:` variant defaults to `prefers-color-scheme: dark` with no config needed. The existing `postcss.config.mjs` is already correct.

`app/page.tsx` currently hard-codes `bg-white` — replace with `bg-slate-100 dark:bg-slate-950`.

---

## Files Changed

| File | Change |
|---|---|
| `components/Translator.tsx` | Card layout, language tabs, label, `aria-describedby`, `aria-busy`, `role="alert"`, focus rings, dark mode |
| `app/page.tsx` | Replace `bg-white` with `bg-slate-100 dark:bg-slate-950` |

`app/globals.css` requires no changes.

---

## What Is NOT Changing

- All translation logic, direction toggle behaviour, loading/error/result state management
- API route and translation utility — untouched
- No new dependencies

## Test Updates Required

The existing `Translator.test.tsx` queries will break and must be updated:

| Old query | Reason broken | New query |
|---|---|---|
| `getByRole('button', { name: /en → es/i })` | Direction is now two tab buttons ("English", "Spanish") + a swap button | `getByRole('button', { name: /swap languages/i })` |
| `getByRole('button', { name: /es → en/i })` | Post-swap direction check — this button no longer exists | Check that "Spanish" tab becomes active: `getByRole('button', { name: /english/i })` should lose active styling, or query `getByRole('button', { name: /swap languages/i })` still exists (swap is always present) |
| `getByPlaceholderText(/enter text/i)` | Still works — placeholder is preserved | No change |
| `screen.getByRole('button', { name: /translate/i })` | Still works | No change |

Specifically for the 3 tests that interact with the direction toggle:
1. **Initial render assertion** (`getByRole('button', { name: /en → es/i })` to verify direction) — replace with `getByRole('button', { name: /english/i })` to confirm the English tab is rendered.
2. **Click to swap** — replace `fireEvent.click(getByRole('button', { name: /en → es/i }))` with `fireEvent.click(getByRole('button', { name: /swap languages/i }))`.
3. **Post-swap assertion** (`getByRole('button', { name: /es → en/i })`) — replace with `getByRole('button', { name: /spanish/i })` to confirm the Spanish tab is now the active/source tab, or verify the placeholder changed to `Enter text in Spanish…`.

The swap button must have `aria-label="Swap languages"` so `getByRole('button', { name: /swap languages/i })` resolves correctly.

---

## Contrast Ratio Summary (all ≥ WCAG AA)

| Element | Light ratio | Dark ratio | Required |
|---|---|---|---|
| Active language tab text (`blue-900` on `blue-100`) | 8.49:1 | — | 4.5:1 |
| Active language tab text (`blue-200` on `blue-900`) | — | 7.29:1 | 4.5:1 |
| Inactive language tab text (`slate-600` on `slate-100`) | 6.92:1 | — | 4.5:1 |
| Inactive language tab text (`slate-300` on `slate-900`) | — | 12.02:1 | 4.5:1 |
| Textarea label (`blue-900` on white) | 10.36:1 | — | 4.5:1 |
| Textarea label (`blue-300` on `slate-800`) | — | 8.11:1 | 4.5:1 |
| Character counter (`slate-700` on white) | 10.35:1 | — | 4.5:1 |
| Character counter (`slate-300` on `slate-800`) | — | 9.85:1 | 4.5:1 |
| Translate button (white on `blue-700`) | 6.7:1 | — | 4.5:1 |
| Translate button (white on `blue-600`) | — | 5.17:1 | 4.5:1 |
| Result text (`blue-900` on `blue-50`) | 9.52:1 | — | 4.5:1 |
| Result text (`blue-200` on `slate-900`) | — | 12.56:1 | 4.5:1 |
| Error text (`red-800` on `red-50`) | 7.6:1 | — | 4.5:1 |
| Error text (`red-300` on `red-950`) | — | 8.51:1 | 4.5:1 |
| Focus ring on inputs/tabs (`blue-600` on card `white`) | 5.17:1 | — | 3:1 |
| Focus ring on inputs/tabs (`blue-300` on `slate-800`) | — | 8.11:1 | 3:1 |
| Focus ring on translate button (white on `blue-700`) | 6.7:1 | — | 3:1 |
| Focus ring on translate button (white on `blue-600`) | — | 5.17:1 | 3:1 |
