import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => {
  const chain = { middleware: () => chain, inputValidator: () => chain, handler: (fn: unknown) => fn };
  return chain;
} }));
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }));
import { bossChat } from './boss.functions';
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
describe('private photos in chat', () => {
  it('sends the actual owner-authorized bytes to the existing visual model', async () => {
    vi.stubEnv('OPENROUTER_API_KEY', 'test-only');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ choices: [{ message: { content: 'Fundo vermelho.' } }] }) });
    vi.stubGlobal('fetch', fetchMock);
    const download = vi.fn().mockResolvedValue({ data: { type: 'image/png', arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer }, error: null });
    const handler = bossChat as unknown as (args: unknown) => Promise<unknown>;
    expect(await handler({ data: { messages: [{ role: 'user', content: 'Que cor?', attachments: ['owner/photo.png'] }] }, context: { userId: 'owner', supabase: { storage: { from: () => ({ download }) } } } })).toEqual({ reply: 'Fundo vermelho.' });
    expect(download).toHaveBeenCalledWith('owner/photo.png');
    const body: unknown = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body).toMatchObject({ model: 'nvidia/nemotron-3.5-super-vl:free', messages: [expect.anything(), { role: 'user', content: [{ type: 'text', text: 'Que cor?' }, { type: 'image_url', image_url: { url: 'data:image/png;base64,AQID' } }] }] });
  });
  it('rejects another owners photo before reading storage or contacting AI', async () => {
    const download = vi.fn();
    const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
    const handler = bossChat as unknown as (args: unknown) => Promise<unknown>;
    await expect(handler({ data: { messages: [{ role: 'user', content: 'Que cor?', attachments: ['other/photo.png'] }] }, context: { userId: 'owner', supabase: { storage: { from: () => ({ download }) } } } })).rejects.toThrow('Fotografia inválida.');
    expect(download).not.toHaveBeenCalled(); expect(fetchMock).not.toHaveBeenCalled();
  });
});