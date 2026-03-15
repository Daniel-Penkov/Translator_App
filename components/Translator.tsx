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

      {/* Result live region — always in DOM so screen readers register it */}
      <div
        aria-live="polite"
        lang={result ? resultLang : undefined}
        className={result ? 'mt-4' : 'sr-only'}
      >
        {result && (
          <div className="text-xs font-bold uppercase tracking-wide text-blue-900 dark:text-blue-300 mb-1.5">
            Translation
          </div>
        )}
        <div
          className={result ? 'rounded-xl border-2 border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-slate-900 p-3 text-sm text-blue-900 dark:text-blue-200' : ''}
        >
          {result}
        </div>
      </div>
    </div>
  );
}
