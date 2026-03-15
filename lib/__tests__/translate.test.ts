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
