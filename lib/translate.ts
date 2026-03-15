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
  if (trimmed.length > MAX_CHARS) {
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

  if (!data.responseData?.translatedText) {
    throw new Error('Invalid API response: missing translation data');
  }

  return data.responseData.translatedText as string;
}
