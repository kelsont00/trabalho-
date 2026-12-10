import { afterEach, describe, expect, it, vi } from 'vitest';
import { generatePuterImage, puterError } from './puter-images';

afterEach(() => { delete window.puter; vi.unstubAllGlobals(); });

describe('Puter images without Lovable credits', () => {
  it('uses Puter and the supplied image model without calling the Lovable gateway', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const txt2img = vi.fn().mockResolvedValue({ src: 'data:image/png;base64,aGVsbG8=' });
    window.puter = { auth: { isSignedIn: () => true, signIn: vi.fn() }, ai: { txt2img } };
    expect(await generatePuterImage('Um gato astronauta')).toBe('data:image/png;base64,aGVsbG8=');
    expect(txt2img).toHaveBeenCalledWith('Um gato astronauta', { model: 'gemini-3-pro-image' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('requires the user to authorize Puter before generation', async () => {
    const txt2img = vi.fn();
    window.puter = { auth: { isSignedIn: () => false, signIn: vi.fn().mockRejectedValue({ code: 'auth_window_closed' }) }, ai: { txt2img } };
    await expect(generatePuterImage('Um gato')).rejects.toEqual({ code: 'auth_window_closed' });
    expect(txt2img).not.toHaveBeenCalled();
  });
  it('does not retry a Gemini response with no image', async () => {
    const failure = new Error('Failed to extract image URL from Gemini response');
    const txt2img = vi.fn().mockRejectedValue(failure);
    window.puter = { auth: { isSignedIn: () => true, signIn: vi.fn() }, ai: { txt2img } };
    await expect(generatePuterImage('Uma paisagem')).rejects.toBe(failure);
    expect(txt2img).toHaveBeenCalledTimes(1);
  });
  it('never retries or falls back when Puter refuses generation', async () => {
    const txt2img = vi.fn().mockRejectedValue({ code: 'insufficient_funds' });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    window.puter = { auth: { isSignedIn: () => true, signIn: vi.fn() }, ai: { txt2img } };
    await expect(generatePuterImage('Um gato')).rejects.toEqual({ code: 'insufficient_funds' });
    expect(txt2img).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(puterError({ code: 'insufficient_funds' })).toContain('conta Puter');
  });
});