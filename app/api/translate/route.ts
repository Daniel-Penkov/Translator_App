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
