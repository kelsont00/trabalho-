import { describe, it, expect, vi } from 'vitest';
import { validatePhoto } from './photo-files';
import { generatePuterImage } from './puter-images';
describe('Photographs requested by the user', () => {
  it('passes the actual uploaded photograph and editing request to the existing image provider', async () => {
    const photo = new File(['photo'], 'portrait.png', { type: 'image/png' });
    const txt2img = vi.fn().mockResolvedValue({ src: 'data:image/png;base64,aGVsbG8=' });
    window.puter = { auth: { isSignedIn: () => true, signIn: vi.fn() }, ai: { txt2img } };
    await generatePuterImage('Muda o fundo para uma praia', photo);
    expect(txt2img).toHaveBeenCalledWith('Muda o fundo para uma praia', { model: 'gemini-3-pro-image', input_images: [photo] });
    delete window.puter;
  });
  it('rejects non-image uploads', () => { expect(() => validatePhoto({ type: 'application/pdf', size: 100 })).toThrow(); });
  it('rejects empty files', () => { expect(() => validatePhoto({ type: 'image/png', size: 0 })).toThrow(); });
});