export const PRO_PRICE_ID = 'price_1UXh4sGPpdIjfQ5lt1HohqkG';
export const PRO_AMOUNT = 1900;
export const PRO_CURRENCY = 'eur';
export const PRO_INTERVAL = 'month';

const BILLING_SITE_ORIGIN = 'https://boss-com.lovable.app';
export function billingReturnOrigin(value: string) {
  // Embedded previews may run on a transient host. Never reflect arbitrary hosts
  // into Stripe return URLs; send them back to the known published app instead.
  try {
    const origin = new URL(value).origin;
    return ['http://localhost:8080', BILLING_SITE_ORIGIN, 'https://id-preview--feb0999a-3841-4b08-9fa1-1c50ff847546.lovable.app', 'https://feb0999a-3841-4b08-9fa1-1c50ff847546.lovableproject.com'].includes(origin) ? origin : BILLING_SITE_ORIGIN;
  } catch { return BILLING_SITE_ORIGIN; }
}

export function effectivePlan(manual: string, subscribed: boolean) {
  return manual === 'enterprise' ? 'enterprise' : manual === 'pro' || subscribed ? 'pro' : 'starter';
}

export function isPaidPro(subscription: { status: string; metadata?: Record<string, string>; items: { data: { price: { id: string } }[] } }, userId: string) {
  return subscription.status === 'active' && subscription.metadata?.['boss_user_id'] === userId && subscription.items.data.some(item => item.price.id === PRO_PRICE_ID);
}