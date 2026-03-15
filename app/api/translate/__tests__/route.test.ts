/**
 * @jest-environment node
 */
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
    expect(translateModule.translateText).toHaveBeenCalledWith('Hello world', 'en-to-es');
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
    const body = await response.json();
    expect(body.error).toBeDefined();
  });

  it('returns 400 on missing direction', async () => {
    const request = new Request('http://localhost/api/translate', {
      method: 'POST',
      body: JSON.stringify({ text: 'Hello' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBeDefined();
  });

  it('returns 400 on invalid direction', async () => {
    const request = new Request('http://localhost/api/translate', {
      method: 'POST',
      body: JSON.stringify({ text: 'Hello', direction: 'fr-to-de' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBeDefined();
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
    const body = await response.json();
    expect(body.error).toBe('Translation request failed');
  });
});
