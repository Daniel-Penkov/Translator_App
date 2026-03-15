# Text Translator App Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Next.js web app that translates text between English and Spanish (both directions), deployed for free on Vercel.

**Architecture:** Single-page Next.js app with a server-side API route that proxies requests to MyMemory's free translation API (no API key required, 1000 req/day free). The UI lets users type text, select direction (EN→ES or ES→EN), and see the translation in real time on submit.

**Tech Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, MyMemory Translation API (free, no key), Vercel Hobby (free tier), Jest + React Testing Library

---

## Chunk 1: Project Scaffolding & Configuration

### Task 1: Initialize Next.js Project

**Files:**
- Create: `package.json`
- Create: `next.config.ts`
- Create: `tsconfig.json`
- Create: `tailwind.config.ts`
- Create: `postcss.config.js`
- Create: `.gitignore`
- Create: `jest.config.ts`
- Create: `jest.setup.ts`

- [ ] **Step 1: Scaffold the project**

```bash
cd /Users/danielpenkov/Daniels_Labratory/Translator_App
npx create-next-app@latest . --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*"
```

When prompted, accept all defaults.

- [ ] **Step 2: Verify scaffold succeeded**

```bash
ls -la
```

Expected: You see `app/`, `package.json`, `next.config.ts`, `tailwind.config.ts`, `tsconfig.json`.

- [ ] **Step 3: Install testing dependencies**

```bash
npm install --save-dev jest jest-environment-jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event ts-jest @types/jest
```

- [ ] **Step 4: Create jest.config.ts**

Create `jest.config.ts`:
```typescript
import type { Config } from 'jest';
import nextJest from 'next/jest.js';

const createJestConfig = nextJest({ dir: './' });

const config: Config = {
  coverageProvider: 'v8',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
};

export default createJestConfig(config);
```

- [ ] **Step 5: Create jest.setup.ts**

Create `jest.setup.ts`:
```typescript
import '@testing-library/jest-dom';
```

- [ ] **Step 6: Add test script to package.json**

In `package.json`, add to `"scripts"`:
```json
"test": "jest",
"test:watch": "jest --watch"
```

- [ ] **Step 7: Commit scaffold**

```bash
git add .
git commit -m "chore: scaffold Next.js project with testing setup"
```

---

## Chunk 2: Translation Service (Core Logic)

### Task 2: Translation Utility (lib/translate.ts)

**Files:**
- Create: `lib/translate.ts`
- Create: `lib/__tests__/translate.test.ts`

**About MyMemory API:**
- URL: `https://api.mymemory.translated.net/get?q={text}&langpair={from}|{to}`
- `langpair` examples: `en|es` (English to Spanish), `es|en` (Spanish to English)
- Free tier: 1000 words/day (no API key needed). Register an email at mymemory.translated.net for 10,000 words/day.
- Response shape: `{ responseData: { translatedText: string }, responseStatus: number }`
- **Note:** MyMemory returns HTTP 200 even for rate-limit errors. Check `responseStatus` in the body (200 = OK, 403/429 = rate limited).

- [ ] **Step 1: Write failing tests**

Create `lib/__tests__/translate.test.ts`:
```typescript
import { translateText, type TranslationDirection } from '../translate';

global.fetch = jest.fn();

describe('translateText', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('translates English to Spanish', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        responseData: { translatedText: 'Hola mundo' },
        responseStatus: 200,
      }),
    });

    const result = await translateText('Hello world', 'en-to-es');
    expect(result).toBe('Hola mundo');
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('langpair=en%7Ces')
    );
  });

  it('translates Spanish to English', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        responseData: { translatedText: 'Hello world' },
        responseStatus: 200,
      }),
    });

    const result = await translateText('Hola mundo', 'es-to-en');
    expect(result).toBe('Hello world');
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('langpair=es%7Cen')
    );
  });

  it('throws on HTTP fetch failure', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 429,
    });

    await expect(translateText('Hello', 'en-to-es')).rejects.toThrow(
      'Translation request failed'
    );
  });

  it('throws when MyMemory returns a non-200 responseStatus', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        responseData: { translatedText: '' },
        responseStatus: 429,
      }),
    });

    await expect(translateText('Hello', 'en-to-es')).rejects.toThrow(
      'Translation service error: 429'
    );
  });

  it('throws on empty input', async () => {
    await expect(translateText('', 'en-to-es')).rejects.toThrow(
      'Input text cannot be empty'
    );
  });

  it('throws on whitespace-only input', async () => {
    await expect(translateText('   ', 'en-to-es')).rejects.toThrow(
      'Input text cannot be empty'
    );
  });

  it('throws on input exceeding character limit', async () => {
    const longText = 'a'.repeat(5001);
    await expect(translateText(longText, 'en-to-es')).rejects.toThrow(
      'Input text exceeds 5000 character limit'
    );
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npx jest lib/__tests__/translate.test.ts --no-coverage
```

Expected: FAIL — `Cannot find module '../translate'`

- [ ] **Step 3: Implement translate.ts**

Create `lib/translate.ts`:
```typescript
export type TranslationDirection = 'en-to-es' | 'es-to-en';

const MYMEMORY_URL = 'https://api.mymemory.translated.net/get';
const MAX_CHARS = 5000;

export async function translateText(
  text: string,
  direction: TranslationDirection
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Input text cannot be empty');
  }
  if (text.length > MAX_CHARS) {
    throw new Error(`Input text exceeds ${MAX_CHARS} character limit`);
  }

  const langpair = direction === 'en-to-es' ? 'en|es' : 'es|en';
  const url = `${MYMEMORY_URL}?q=${encodeURIComponent(trimmed)}&langpair=${encodeURIComponent(langpair)}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Translation request failed');
  }

  const data = await response.json();

  if (data.responseStatus !== 200) {
    throw new Error(`Translation service error: ${data.responseStatus}`);
  }

  return data.responseData.translatedText as string;
}
```

- [ ] **Step 4: Run tests — confirm they pass**

```bash
npx jest lib/__tests__/translate.test.ts --no-coverage
```

Expected: PASS — 7 tests

- [ ] **Step 5: Commit**

```bash
git add lib/translate.ts lib/__tests__/translate.test.ts
git commit -m "feat: add translation utility with MyMemory API"
```

---

## Chunk 3: API Route

### Task 3: Next.js API Route (app/api/translate/route.ts)

**Files:**
- Create: `app/api/translate/route.ts`
- Create: `app/api/translate/__tests__/route.test.ts`

This API route is a thin server-side proxy so the browser never calls the external API directly (avoids CORS issues and keeps rate-limit headers server-side).

- [ ] **Step 1: Write failing tests**

Create `app/api/translate/__tests__/route.test.ts`:
```typescript
import { POST } from '../route';
import * as translateModule from '@/lib/translate';

jest.mock('@/lib/translate');

describe('POST /api/translate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns translated text on success', async () => {
    (translateModule.translateText as jest.Mock).mockResolvedValueOnce('Hola mundo');

    const request = new Request('http://localhost/api/translate', {
      method: 'POST',
      body: JSON.stringify({ text: 'Hello world', direction: 'en-to-es' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ translatedText: 'Hola mundo' });
  });

  it('returns 400 on missing text', async () => {
    const request = new Request('http://localhost/api/translate', {
      method: 'POST',
      body: JSON.stringify({ direction: 'en-to-es' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it('returns 400 on missing direction', async () => {
    const request = new Request('http://localhost/api/translate', {
      method: 'POST',
      body: JSON.stringify({ text: 'Hello' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it('returns 400 on invalid direction', async () => {
    const request = new Request('http://localhost/api/translate', {
      method: 'POST',
      body: JSON.stringify({ text: 'Hello', direction: 'fr-to-de' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it('returns 500 when translation service fails', async () => {
    (translateModule.translateText as jest.Mock).mockRejectedValueOnce(
      new Error('Translation request failed')
    );

    const request = new Request('http://localhost/api/translate', {
      method: 'POST',
      body: JSON.stringify({ text: 'Hello', direction: 'en-to-es' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const response = await POST(request);
    expect(response.status).toBe(500);
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npx jest app/api/translate/__tests__/route.test.ts --no-coverage
```

Expected: FAIL — `Cannot find module '../route'`

- [ ] **Step 3: Implement the route**

Create `app/api/translate/route.ts`:
```typescript
import { NextResponse } from 'next/server';
import { translateText, type TranslationDirection } from '@/lib/translate';

const VALID_DIRECTIONS: TranslationDirection[] = ['en-to-es', 'es-to-en'];

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  if (!body || typeof body.text !== 'string' || !body.text.trim()) {
    return NextResponse.json({ error: 'Missing or invalid text' }, { status: 400 });
  }

  if (!VALID_DIRECTIONS.includes(body.direction)) {
    return NextResponse.json(
      { error: 'Invalid direction. Use en-to-es or es-to-en' },
      { status: 400 }
    );
  }

  try {
    const translatedText = await translateText(body.text, body.direction as TranslationDirection);
    return NextResponse.json({ translatedText });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Translation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
```

- [ ] **Step 4: Run tests — confirm they pass**

```bash
npx jest app/api/translate/__tests__/route.test.ts --no-coverage
```

Expected: PASS — 5 tests

- [ ] **Step 5: Commit**

```bash
git add app/api/translate/route.ts app/api/translate/__tests__/route.test.ts
git commit -m "feat: add /api/translate POST route"
```

---

## Chunk 4: Translator UI Component

### Task 4: Translator Component (components/Translator.tsx)

**Files:**
- Create: `components/Translator.tsx`
- Create: `components/__tests__/Translator.test.tsx`

The component handles:
- Text input (source)
- Direction toggle button (EN→ES / ES→EN) — also clears text and result
- Translate button
- Output display
- Loading state
- Error display

- [ ] **Step 1: Write failing tests**

Create `components/__tests__/Translator.test.tsx`:
```typescript
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Translator from '../Translator';

global.fetch = jest.fn();

describe('Translator component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders input, direction toggle, and translate button', () => {
    render(<Translator />);
    expect(screen.getByPlaceholderText(/enter text/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /en → es/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /translate/i })).toBeInTheDocument();
  });

  it('toggles direction label and clears input when direction button is clicked', async () => {
    render(<Translator />);
    const input = screen.getByPlaceholderText(/enter text/i);
    await userEvent.type(input, 'Hello');
    expect(input).toHaveValue('Hello');

    await userEvent.click(screen.getByRole('button', { name: /en → es/i }));

    expect(screen.getByRole('button', { name: /es → en/i })).toBeInTheDocument();
    expect(input).toHaveValue('');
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

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npx jest components/__tests__/Translator.test.tsx --no-coverage
```

Expected: FAIL — `Cannot find module '../Translator'`

- [ ] **Step 3: Implement Translator.tsx**

Create `components/Translator.tsx`:
```typescript
'use client';

import { useState } from 'react';

type Direction = 'en-to-es' | 'es-to-en';

const DIRECTION_LABELS: Record<Direction, string> = {
  'en-to-es': 'EN → ES',
  'es-to-en': 'ES → EN',
};

const PLACEHOLDERS: Record<Direction, string> = {
  'en-to-es': 'Enter text in English…',
  'es-to-en': 'Enter text in Spanish…',
};

export default function Translator() {
  const [text, setText] = useState('');
  const [direction, setDirection] = useState<Direction>('en-to-es');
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

  return (
    <div className="flex flex-col gap-6 w-full max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-center">Translator</h1>

      <div className="flex justify-center">
        <button
          onClick={toggleDirection}
          className="px-4 py-2 rounded-full bg-blue-100 text-blue-700 font-semibold hover:bg-blue-200 transition"
          aria-label={DIRECTION_LABELS[direction]}
        >
          {DIRECTION_LABELS[direction]}
        </button>
      </div>

      <textarea
        value={text}
        onChange={(e) => handleTextChange(e.target.value)}
        placeholder={PLACEHOLDERS[direction]}
        rows={5}
        maxLength={5000}
        className="w-full rounded-xl border border-gray-300 p-4 text-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
      />

      <div className="flex items-center justify-between text-sm text-gray-400">
        <span>{text.length} / 5000</span>
      </div>

      <button
        onClick={handleTranslate}
        disabled={!text.trim() || loading}
        className="w-full py-3 rounded-xl bg-blue-600 text-white text-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        {loading ? 'Translating…' : 'Translate'}
      </button>

      {error && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-lg">
          {result}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run tests — confirm they pass**

```bash
npx jest components/__tests__/Translator.test.tsx --no-coverage
```

Expected: PASS — 7 tests

- [ ] **Step 5: Commit**

```bash
git add components/Translator.tsx components/__tests__/Translator.test.tsx
git commit -m "feat: add Translator UI component"
```

---

## Chunk 5: Pages & Deployment

### Task 5: Wire Up Root Page

**Files:**
- Modify: `app/page.tsx`
- Modify: `app/layout.tsx`
- Create: `app/__tests__/page.test.tsx`

- [ ] **Step 1: Write a failing smoke test for the page**

Create `app/__tests__/page.test.tsx`:
```typescript
import { render, screen } from '@testing-library/react';
import Home from '../page';

// Translator makes no fetch calls on mount; no need to mock fetch here.
describe('Home page', () => {
  it('renders the Translator heading', () => {
    render(<Home />);
    expect(screen.getByRole('heading', { name: /translator/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
npx jest app/__tests__/page.test.tsx --no-coverage
```

Expected: FAIL — heading not found (page currently renders Next.js default content)

- [ ] **Step 3: Update app/page.tsx**

Replace contents of `app/page.tsx` with:
```typescript
import Translator from '@/components/Translator';

export default function Home() {
  return (
    <main className="min-h-screen bg-white flex items-start justify-center pt-20 px-4">
      <Translator />
    </main>
  );
}
```

- [ ] **Step 4: Update metadata in app/layout.tsx**

In `app/layout.tsx`, update the `metadata` export:
```typescript
export const metadata: Metadata = {
  title: 'EN ↔ ES Translator',
  description: 'Translate text between English and Spanish instantly.',
};
```

- [ ] **Step 5: Run page smoke test — confirm it passes**

```bash
npx jest app/__tests__/page.test.tsx --no-coverage
```

Expected: PASS — 1 test

- [ ] **Step 6: Run all tests**

```bash
npx jest --no-coverage
```

Expected: All tests PASS (1 + 7 + 5 + 7 = 20 tests).

- [ ] **Step 7: Run dev server and manually verify**

```bash
npm run dev
```

Open `http://localhost:3000` in browser. Verify:
- [ ] "Translator" heading visible
- [ ] "EN → ES" toggle button visible
- [ ] Textarea accepts input
- [ ] Clicking toggle switches to "ES → EN" and clears the input
- [ ] Translate button is disabled when textarea is empty
- [ ] Entering text and clicking Translate returns a Spanish translation

Stop dev server with `Ctrl+C`.

- [ ] **Step 8: Commit**

```bash
git add app/page.tsx app/layout.tsx app/__tests__/page.test.tsx
git commit -m "feat: wire Translator component into root page"
```

---

### Task 6: Deploy to Vercel

**No environment variables are required** — MyMemory needs no API key.

**Option A — GitHub Integration (recommended, zero CLI):**

- [ ] **Step 1: Push to GitHub**

```bash
git remote add origin https://github.com/<your-username>/Translator_App.git
git push -u origin main
```

- [ ] **Step 2: Import on Vercel**

1. Go to [vercel.com/new](https://vercel.com/new)
2. Click "Import Git Repository"
3. Select your `Translator_App` repo
4. Leave all settings as defaults — Vercel auto-detects Next.js
5. Click "Deploy"

- [ ] **Step 3: Verify live URL**

Vercel will provide a URL like `https://translator-app-xxxx.vercel.app`. Open it and confirm the app works end-to-end.

---

**Option B — Vercel CLI (alternative):**

- [ ] **Step 1: Install Vercel CLI**

```bash
npm install -g vercel
```

- [ ] **Step 2: Deploy to preview**

```bash
vercel
```

Follow prompts: link to your Vercel account, accept all defaults. CLI outputs a preview URL.

- [ ] **Step 3: Promote to production**

```bash
vercel --prod
```

---

## Cost Summary

| Service | Cost |
|---|---|
| MyMemory Translation API | **Free** — 1000 words/day (no key). Register email for 10,000 words/day |
| Vercel Hobby Hosting | **Free** — includes HTTPS, CDN, custom domain |
| **Total** | **$0/month** |

If you exceed MyMemory's free limits, the next cheapest option is DeepL Free (500,000 chars/month free with API key).

---

## File Map (Final State)

```
Translator_App/
├── app/
│   ├── globals.css                         # Tailwind base styles (generated by scaffold)
│   ├── layout.tsx                          # Root layout + metadata
│   ├── page.tsx                            # Home page — renders <Translator />
│   ├── __tests__/
│   │   └── page.test.tsx                   # Smoke test for home page
│   └── api/
│       └── translate/
│           ├── route.ts                    # POST /api/translate
│           └── __tests__/
│               └── route.test.ts
├── components/
│   ├── Translator.tsx                      # Main UI component
│   └── __tests__/
│       └── Translator.test.tsx
├── lib/
│   ├── translate.ts                        # MyMemory API wrapper
│   └── __tests__/
│       └── translate.test.ts
├── docs/
│   └── superpowers/
│       └── plans/
│           └── 2026-03-14-text-translator.md
├── jest.config.ts
├── jest.setup.ts
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```
