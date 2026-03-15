'use client';

import { useState } from 'react';
import type { TranslationDirection } from '@/lib/translate';

const DIRECTION_LABELS: Record<TranslationDirection, string> = {
  'en-to-es': 'EN → ES',
  'es-to-en': 'ES → EN',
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
        <div aria-live="polite" className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div
          aria-live="polite"
          lang={direction === 'en-to-es' ? 'es' : 'en'}
          className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-lg"
        >
          {result}
        </div>
      )}
    </div>
  );
}
