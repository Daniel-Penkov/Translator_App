# WCAG AA Compliance + Visual Polish Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign `components/Translator.tsx` and update `app/page.tsx` to fix all WCAG 2.1 AA failures and apply the Option B card layout with a blue-family palette and Dark Slate dark mode.

**Architecture:** Two files change. Tests are updated first (TDD) so they fail against the old component, then the component is rewritten to make them pass. `app/page.tsx` gets a one-line background change. All translation logic, API routes, and utilities are untouched.

**Tech Stack:** Next.js 14 App Router, TypeScript, Tailwind CSS v4, Jest 30 + React Testing Library

---

## ## Chunk 1: Test updates + component redesign

### Task 1: Update Translator tests (TDD — write new queries before touching the component)

**Files:**
- Modify: `components/__tests__/Translator.test.tsx`

The existing test suite has 7 tests. Three of them will break when the component is redesigned because they query for the old direction-toggle button by its label (`/en → es/i`, `/es → en/i`). Update those queries now so the tests **fail against the current component** — confirming the tests are correctly wired before we change the implementation.

**Background — what the redesign changes:**
- The single pill button `EN → ES` is replaced by: `<span>English</span>` + `<button aria-label="Swap languages">⇄</button>` + `<span>Spanish</span>`
- After clicking Swap with direction `en-to-es`, direction becomes `es-to-en` and the placeholder changes to `"Enter text in Spanish…"`
- Tests must query the swap button by its `aria-label` and verify the swap by checking the placeholder text

- [ ] **Step 1: Update the three affected tests in `components/__tests__/Translator.test.tsx`**

Replace the entire file content with:

```tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Translator from '../Translator';

global.fetch = jest.fn();

describe('Translator component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders input, swap button, and translate button', () => {
    render(<Translator />);
    expect(screen.getByPlaceholderText(/enter text/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /swap languages/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /translate/i })).toBeInTheDocument();
  });

  it('swaps language direction and clears input when swap button is clicked', async () => {
    render(<Translator />);
    const input = screen.getByPlaceholderText(/enter text in english/i);
    await userEvent.type(input, 'Hello');
    expect(input).toHaveValue('Hello');

    await userEvent.click(screen.getByRole('button', { name: /swap languages/i }));

    expect(screen.getByPlaceholderText(/enter text in spanish/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/enter text in spanish/i)).toHaveValue('');
  });

  it('shows translated text after successful translation', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ translatedText: 'Hola mundo' }),
    });

    render(<Translator />);
    await userEvent.type(screen.getByPlaceholderText(/enter text/i), 'Hello world');
    await userEvent.click(screen.getByRole('button', { name: /translate/i }));

    await waitFor(() => {
      expect(screen.getByText('Hola mundo')).toBeInTheDocument();
    });
  });

  it('shows loading state while translating and clears it afterwards', async () => {
    let resolvePromise!: (value: unknown) => void;
    (global.fetch as jest.Mock).mockReturnValueOnce(
      new Promise((res) => { resolvePromise = res; })
    );

    render(<Translator />);
    await userEvent.type(screen.getByPlaceholderText(/enter text/i), 'Hello');
    await userEvent.click(screen.getByRole('button', { name: /translate/i }));

    expect(screen.getByText(/translating/i)).toBeInTheDocument();

    resolvePromise({
      ok: true,
      json: async () => ({ translatedText: 'Hola' }),
    });

    await waitFor(() => {
      expect(screen.queryByText(/translating/i)).not.toBeInTheDocument();
    });
  });

  it('shows error message on failed translation', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Translation request failed' }),
    });

    render(<Translator />);
    await userEvent.type(screen.getByPlaceholderText(/enter text/i), 'Hello');
    await userEvent.click(screen.getByRole('button', { name: /translate/i }));

    await waitFor(() => {
      expect(screen.getByText(/translation request failed/i)).toBeInTheDocument();
    });
  });

  it('disables translate button when input is empty', () => {
    render(<Translator />);
    expect(screen.getByRole('button', { name: /translate/i })).toBeDisabled();
  });

  it('clears output when input changes after a translation', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ translatedText: 'Hola' }),
    });

    render(<Translator />);
    const input = screen.getByPlaceholderText(/enter text/i);
    await userEvent.type(input, 'Hello');
    await userEvent.click(screen.getByRole('button', { name: /translate/i }));
    await waitFor(() => expect(screen.getByText('Hola')).toBeInTheDocument());

    await userEvent.type(input, ' world');
    expect(screen.queryByText('Hola')).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run updated tests — expect 2 failures**

```bash
PATH="/tmp/node-v20.17.0-darwin-x64/bin:$PATH" npx jest components/__tests__/Translator.test.tsx --no-coverage
```

Expected: 2 FAIL (the "renders" and "swaps" tests), 5 PASS. The 2 failing tests confirm the new queries are correctly wired to functionality that doesn't exist yet.

If all 7 tests pass, something is wrong — the old component must still have the `en → es` button. Stop and investigate before continuing.

If more than 2 tests fail, the other tests may have been unintentionally broken. Fix before continuing.

- [ ] **Step 3: Commit the failing tests**

```bash
git add components/__tests__/Translator.test.tsx
git commit -m "test: update Translator tests for swap-button language row"
```

---

### Task 2: Rewrite Translator.tsx with WCAG AA compliance and visual redesign

**Files:**
- Modify: `components/Translator.tsx`

Replace the component with the new card layout. All translation logic (`toggleDirection`, `handleTextChange`, `handleTranslate`, state) is preserved unchanged — only the JSX and class names change.

Key WCAG fixes applied:
- `<label htmlFor="source-text">` visible label (fixes 1.3.1)
- `aria-describedby="char-count"` on textarea (links counter)
- `id="char-count"` on counter element
- `focus-visible:outline-blue-600` focus ring on inputs/tabs (fixes 1.4.11 + 2.4.7)
- `focus-visible:outline-white` on translate button (same-hue blue-on-blue = 1.3:1, white = 6.7:1)
- `aria-busy={loading}` on translate button (fixes 4.1.3)
- `role="alert"` on error div (replaces `aria-live="polite"` which conflicts with assertive implied by role="alert")
- `text-slate-700` char counter on white = 10.35:1 (fixes 1.4.3, was `text-gray-400` = 2.54:1)

- [ ] **Step 1: Replace `components/Translator.tsx` with the full redesigned component**

```tsx
'use client';

import { useState } from 'react';
import type { TranslationDirection } from '@/lib/translate';

const SOURCE_LANG: Record<TranslationDirection, string> = {
  'en-to-es': 'English',
  'es-to-en': 'Spanish',
};

const TARGET_LANG: Record<TranslationDirection, string> = {
  'en-to-es': 'Spanish',
  'es-to-en': 'English',
};

const PLACEHOLDERS: Record<TranslationDirection, string> = {
  'en-to-es': 'Enter text in English…',
  'es-to-en': 'Enter text in Spanish…',
};

export default function Translator() {
  const [text, setText] = useState('');
  const [direction, setDirection] = useState<TranslationDirection>('en-to-es');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function toggleDirection() {
    setDirection((d) => (d === 'en-to-es' ? 'es-to-en' : 'en-to-es'));
    setText('');
    setResult('');
    setError('');
  }

  function handleTextChange(value: string) {
    setText(value);
    setResult('');
    setError('');
  }

  async function handleTranslate() {
    if (!text.trim()) return;
    setLoading(true);
    setError('');
    setResult('');

    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, direction }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Translation failed');
      } else {
        setResult(data.translatedText);
      }
    } catch {
      setError('Network error — please try again');
    } finally {
      setLoading(false);
    }
  }

  const resultLang = direction === 'en-to-es' ? 'es' : 'en';

  return (
    <div className="w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl shadow-lg dark:shadow-2xl p-7">
      <h1 className="text-2xl font-bold text-center text-slate-900 dark:text-slate-100 mb-5">
        Translator
      </h1>

      {/* Language selector row */}
      <div className="flex items-center justify-center gap-2 mb-5">
        <span className="bg-blue-100 text-blue-900 border-2 border-blue-700 font-bold rounded-lg px-4 py-1.5 text-sm dark:bg-blue-900 dark:text-blue-200 dark:border-blue-400">
          {SOURCE_LANG[direction]}
        </span>
        <button
          onClick={toggleDirection}
          aria-label="Swap languages"
          className="bg-white dark:bg-slate-900 border-2 border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-300 w-9 h-9 rounded-full flex items-center justify-center text-base font-bold focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-300"
        >
          ⇄
        </button>
        <span className="bg-slate-100 text-slate-600 border-2 border-slate-300 font-semibold rounded-lg px-4 py-1.5 text-sm dark:bg-slate-900 dark:text-slate-300 dark:border-slate-600">
          {TARGET_LANG[direction]}
        </span>
      </div>

      {/* Label */}
      <label
        htmlFor="source-text"
        className="block text-xs font-bold uppercase tracking-wide text-blue-900 dark:text-blue-300 mb-1.5"
      >
        Text to translate
      </label>

      {/* Textarea */}
      <textarea
        id="source-text"
        value={text}
        onChange={(e) => handleTextChange(e.target.value)}
        placeholder={PLACEHOLDERS[direction]}
        rows={4}
        maxLength={5000}
        aria-describedby="char-count"
        className="w-full border-2 border-blue-200 dark:border-slate-600 rounded-xl p-3 text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-900 resize-none focus:outline-none focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-300"
      />

      {/* Character counter */}
      <div
        id="char-count"
        className="text-right text-xs font-medium text-slate-700 dark:text-slate-300 mt-1 mb-4"
      >
        {text.length} / 5000
      </div>

      {/* Translate button */}
      <button
        onClick={handleTranslate}
        disabled={!text.trim() || loading}
        aria-busy={loading}
        className="w-full py-3 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-bold text-base disabled:opacity-50 disabled:cursor-not-allowed transition focus-visible:outline focus-visible:outline-3 focus-visible:outline-white focus-visible:outline-offset-2"
      >
        {loading ? 'Translating…' : 'Translate'}
      </button>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border-2 border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950 p-3 text-sm text-red-800 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="mt-4">
          <div className="text-xs font-bold uppercase tracking-wide text-blue-900 dark:text-blue-300 mb-1.5">
            Translation
          </div>
          <div
            aria-live="polite"
            lang={resultLang}
            className="rounded-xl border-2 border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-slate-900 p-3 text-sm text-blue-900 dark:text-blue-200"
          >
            {result}
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Run all tests — expect all 7 to pass**

```bash
PATH="/tmp/node-v20.17.0-darwin-x64/bin:$PATH" npx jest --no-coverage
```

Expected output:
```
PASS  components/__tests__/Translator.test.tsx
PASS  app/__tests__/page.test.tsx
PASS  app/api/translate/__tests__/route.test.ts
PASS  lib/__tests__/translate.test.ts

Test Suites: 4 passed, 4 total
Tests:       20 passed, 20 total
```

If any test fails, read the error message carefully. Common issues:
- "Unable to find role button with name /swap languages/i" → confirm the swap button has `aria-label="Swap languages"` (exact capitalisation)
- "Unable to find element with placeholder text /enter text in english/i" → confirm `PLACEHOLDERS` map matches
- Snapshot mismatches → delete any `.snap` files and re-run

- [ ] **Step 3: Commit the redesigned component**

```bash
git add components/Translator.tsx
git commit -m "feat: WCAG AA redesign — card layout, language tabs, labels, focus rings, dark mode"
```

---

### Task 3: Update page.tsx background

**Files:**
- Modify: `app/page.tsx`

`app/page.tsx` hard-codes `bg-white` on the page wrapper. The card design requires a slate background so the white card is visible against the page.

- [ ] **Step 1: Update background classes in `app/page.tsx`**

Replace the entire file:

```tsx
import Translator from '@/components/Translator';

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-100 dark:bg-slate-950 flex items-start justify-center pt-20 px-4">
      <Translator />
    </main>
  );
}
```

- [ ] **Step 2: Run all tests — expect all 20 to pass**

```bash
PATH="/tmp/node-v20.17.0-darwin-x64/bin:$PATH" npx jest --no-coverage
```

Expected: 20 passed, 0 failed.

- [ ] **Step 3: Commit**

```bash
git add app/page.tsx
git commit -m "feat: update page background for card layout dark mode"
```

---

### Task 4: Push to GitHub

- [ ] **Step 1: Push all commits**

```bash
git push origin main
```

Expected: All 3 new commits pushed successfully.
