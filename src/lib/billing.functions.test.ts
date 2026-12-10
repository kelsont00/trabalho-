import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@tanstack/react-start', () => ({ createServerFn: () => {
  const chain = { middleware: () => chain, inputValidator: () => chain, handler: (fn: unknown) => fn };
  return chain;
} }));
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }));
import { resolveBilling } from './billing.functions';

function context(plan: string) {
  const query = { select: () => query, eq: () => query, maybeSingle: async () => ({ data: { plan }, error: null }) };
  return { userId: 'owner', supabase: { auth: { getUser: async () => ({ data: { user: { email: 'owner@example.com' } } }) }, from: () => query } };
}

beforeEach(() => {
  vi.stubEnv('STRIPE_LIVE_API_KEY', '');
  vi.stubEnv('STRIPE_SECRET_KEY', '');
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('administrator plans remain independent of Stripe', () => {
  it.each(['pro', 'enterprise'])('preserves %s without Stripe credentials', async (plan) => {
    const result = await resolveBilling(context(plan));
    expect(result.plan).toBe(plan);
    expect(result.subscribed).toBe(false);
    expect(result.billingWarning).not.toBe('');
  });
  it.each(['pro', 'enterprise'])('preserves %s when Stripe is offline', async (plan) => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'test-credential');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const result = await resolveBilling(context(plan));
    expect(result.plan).toBe(plan);
    expect(result.billingWarning).not.toBe('');
  });
  it('does not confirm an unpaid Starter as Pro when verification fails', async () => {
    await expect(resolveBilling(context('starter'))).rejects.toThrow();
  });
});