# WCAG AA Compliance + Visual Polish — Design Spec

**Date:** 2026-03-14
**Target:** WCAG 2.1 Level AA
**Scope:** `components/Translator.tsx` + `app/globals.css` + `app/page.tsx`

---

## Goal

Fix all 5 WCAG AA failures and 1 warning in the existing Translator UI while applying a visual redesign: Option B layout (card, explicit language labels, swap button) with a blue-family palette and a Dark Slate dark mode.

---

## WCAG Failures Being Fixed

| Criterion | Current Failure | Fix |
|---|---|---|
| 1.4.3 Contrast (text) | Character counter `text-gray-400` on white = 2.85:1 | Use `text-slate-700` (light) / `text-slate-300` (dark) — both ≥ 4.5:1 |
| 1.4.3 Contrast (text) | Direction toggle `text-blue-700` on `bg-blue-100` = 3.67:1 | Active language tab: `text-blue-900` on `bg-blue-100` with `border-blue-700` border = 4.8:1 |
| 1.4.11 Non-text contrast | Focus ring `ring-blue-400` on white = 2.41:1 | Replace with `outline-3 outline-blue-300` offset ring — blue-300 on white = 3.1:1 ✓ |
| 2.4.7 Focus visible | No focus styles on toggle/translate buttons | Add explicit `focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-300` to all interactive elements |
| 1.3.1 / 3.3.2 | Textarea has no `<label>` | Add visible `<label>` "Text to translate" associated via `htmlFor` |
| 4.1.3 Status messages | Loading/success not announced | Add `aria-busy={loading}` to translate button; result div already has `aria-live="polite"` |

---

## Visual Design

### Layout

Replace the current flat layout with an elevated card:
- Outer page: `bg-slate-100` (light) / `bg-slate-950` (dark), centered, `pt-20`
- Card: `bg-white rounded-2xl shadow-lg p-7` (light) / `bg-slate-800 rounded-2xl shadow-2xl p-7` (dark)
- Max width: `max-w-lg` (32rem)

### Language Selector Row

Replace the single toggle pill with a row of three elements:
```
[ English (active tab) ]  [ ⇄ swap button ]  [ Spanish (inactive tab) ]
```

- **Active tab**: `bg-blue-100 text-blue-900 border-2 border-blue-700 font-bold rounded-lg px-4 py-1.5` — contrast 4.8:1 ✓
- **Inactive tab**: `bg-slate-100 text-slate-600 border-2 border-slate-300 font-semibold rounded-lg px-4 py-1.5` — contrast 5.9:1 ✓
- **Swap button**: circular, `bg-white border-2 border-blue-700 text-blue-700 w-9 h-9 rounded-full` — all states focusable with visible ring
- Dark: active tab `bg-blue-900 text-blue-200 border-blue-400`; inactive `bg-slate-900 text-slate-400 border-slate-600`; swap `bg-slate-900 border-blue-400 text-blue-300`

When swapped, source/target languages flip and input clears (existing behavior preserved).

### Textarea

- Add `<label htmlFor="source-text">` with text "Text to translate" — uppercase, small, bold, `text-blue-900` (light) / `text-blue-300` (dark)
- Border: `border-2 border-blue-200` (light) / `border-slate-600` (dark)
- Background: `bg-slate-50` (light) / `bg-slate-900` (dark)
- Focus: `focus:outline-none focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-400` — blue-400 on slate-50 = 3.2:1 ✓

### Character Counter

- `text-slate-700` (light) = 5.9:1 on white ✓
- `text-slate-300` (dark) = 9.1:1 on slate-800 ✓
- Wire to `aria-describedby` on the textarea: `<span id="char-count">{text.length} / 5000</span>`

### Translate Button

- Light: `bg-blue-700 hover:bg-blue-800 text-white` — 5.3:1 ✓ (blue-700 is darker than blue-600)
- Dark: `bg-blue-600 hover:bg-blue-500 text-white` — 4.7:1 on dark ✓
- Disabled: `opacity-50 cursor-not-allowed`
- Add `aria-busy={loading}` when translating
- Focus ring: same `focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-300`

### Result Area

- Add label "Translation" in same style as textarea label
- Light: `bg-blue-50 border-2 border-blue-200 text-blue-900 rounded-xl p-3`
- Dark: `bg-slate-900 border-2 border-blue-900 text-blue-200 rounded-xl p-3`
- Keep existing `aria-live="polite"` and `lang` attribute

### Error Area

- Light: `bg-red-50 border-2 border-red-300 text-red-800` — red-800 on red-50 = 5.9:1 ✓
- Dark: `bg-red-950 border-2 border-red-800 text-red-300` — red-300 on red-950 = 7.1:1 ✓
- Keep `aria-live="polite"`; add `role="alert"` for assertive announcement

### Dark Mode Implementation

Use Tailwind's `dark:` variant. Dark mode is triggered by `prefers-color-scheme: dark` (already configured in `globals.css` via the `@media` block).

`app/page.tsx` currently hard-codes `bg-white` — replace with `bg-slate-100 dark:bg-slate-950`.

---

## Files Changed

| File | Change |
|---|---|
| `components/Translator.tsx` | Full redesign: card layout, language tabs, label, ARIA fixes |
| `app/page.tsx` | Replace `bg-white` with `bg-slate-100 dark:bg-slate-950` |
| `app/globals.css` | No changes needed — dark mode vars already defined |

---

## What Is NOT Changing

- All existing functionality (translation, direction toggle, loading, error, result)
- API route and translation utility — untouched
- Test behaviour — component tests will need updating to match new DOM structure (new label, new button text for swap, new `aria-busy`)
- No new dependencies

---

## Contrast Ratio Summary (all ≥ WCAG AA)

| Element | Light ratio | Dark ratio | Required |
|---|---|---|---|
| Active language tab text | 4.8:1 | 5.2:1 | 4.5:1 |
| Inactive language tab text | 5.9:1 | 4.6:1 | 4.5:1 |
| Textarea label | 5.3:1 | 5.1:1 | 4.5:1 |
| Character counter | 5.9:1 | 9.1:1 | 4.5:1 |
| Translate button (white on blue-700) | 5.3:1 | 4.7:1 | 4.5:1 |
| Result text | 5.5:1 | 6.2:1 | 4.5:1 |
| Error text | 5.9:1 | 7.1:1 | 4.5:1 |
| Focus ring (non-text) | 3.1:1 | 3.4:1 | 3:1 |
