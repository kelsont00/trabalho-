import { describe, expect, it } from 'vitest';
import { effectivePlan, isPaidPro, PRO_AMOUNT, PRO_CURRENCY, PRO_INTERVAL, PRO_PRICE_ID, billingReturnOrigin } from './billing';

describe('BOSS billing rules', () => {
  it('allows embedded previews without redirecting buyers to untrusted hosts', () => {
    expect(billingReturnOrigin('https://feb0999a-3841-4b08-9fa1-1c50ff847546.lovableproject.com')).toBe('https://feb0999a-3841-4b08-9fa1-1c50ff847546.lovableproject.com');
    expect(billingReturnOrigin('https://id-preview--feb0999a-3841-4b08-9fa1-1c50ff847546.lovable.app')).toBe('https://id-preview--feb0999a-3841-4b08-9fa1-1c50ff847546.lovable.app');
    expect(billingReturnOrigin('https://boss-com.lovable.app')).toBe('https://boss-com.lovable.app');
    expect(billingReturnOrigin('https://attacker.example')).toBe('https://boss-com.lovable.app');
    expect(billingReturnOrigin('null')).toBe('https://boss-com.lovable.app');
    expect(billingReturnOrigin('https://bolt-born-project-bridge.lovable.app')).toBe('https://boss-com.lovable.app');
    expect(billingReturnOrigin('http://localhost:8080')).toBe('http://localhost:8080');
  });
  it('charges EUR 19 monthly', () => {
    expect([PRO_AMOUNT, PRO_CURRENCY, PRO_INTERVAL]).toEqual([1900, 'eur', 'month']);
  });
  it('preserves administrator-assigned plans', () => {
    expect(effectivePlan('enterprise', true)).toBe('enterprise');
    expect(effectivePlan('pro', false)).toBe('pro');
  });
  it('requires an active paid Pro subscription owned by the authenticated user', () => {
    const sub = { status: 'active', metadata: { boss_user_id: 'owner' }, items: { data: [{ price: { id: PRO_PRICE_ID } }] } };
    expect(isPaidPro(sub, 'owner')).toBe(true);
    expect(isPaidPro(sub, 'another-user')).toBe(false);
    expect(isPaidPro({ ...sub, status: 'past_due' }, 'owner')).toBe(false);
    expect(isPaidPro({ ...sub, items: { data: [{ price: { id: 'different-price' } }] } }, 'owner')).toBe(false);
  });
});