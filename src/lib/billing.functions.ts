import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { PRO_PRICE_ID, effectivePlan, isPaidPro, billingReturnOrigin } from './billing';

type StripeCustomer = { id: string; metadata?: Record<string, string> };
type StripeSubscription = { id: string; status: string; metadata?: Record<string, string>; cancel_at_period_end: boolean; items: { data: { price: { id: string }; current_period_end?: number }[] } };

async function stripeRequest<T>(path: string, key: string, body?: URLSearchParams): Promise<T> {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Stripe-Version': '2025-08-27.basil' },
    body: body ?? null,
  });
  if (!response.ok) throw new Error('Não foi possível contactar o Stripe. Tenta novamente ou contacta o administrador.');
  return response.json() as Promise<T>;
}

async function findCustomer(email: string, userId: string, key: string) {
  const customers = await stripeRequest<{ data: StripeCustomer[] }>(`customers?${new URLSearchParams({ email, limit: '100' })}`, key);
  return customers.data.find(customer => customer.metadata?.['boss_user_id'] === userId);
}

async function findSubscription(customerId: string, userId: string, key: string) {
  const subscriptions = await stripeRequest<{ data: StripeSubscription[] }>(`subscriptions?${new URLSearchParams({ customer: customerId, status: 'all', limit: '100' })}`, key);
  return subscriptions.data.find(subscription => isPaidPro(subscription, userId));
}

export async function resolveBilling(context: { supabase: any; userId: string }) {
  const key = process.env['STRIPE_LIVE_API_KEY'] || process.env['STRIPE_SECRET_KEY'];
  const { data: auth } = await context.supabase.auth.getUser();
  if (!auth.user?.email) throw new Error('Inicia sessão para consultar a assinatura.');
  const { data: manual, error } = await context.supabase.from('user_plans').select('plan').eq('user_id', context.userId).maybeSingle();
  if (error) throw new Error('Não foi possível consultar o plano.');
  const manualPlan = effectivePlan(manual?.plan || 'starter', false);
  const manualFallback = (billingWarning: string) => ({ plan: manualPlan, subscribed: false, subscriptionEnd: null, cancelling: false, billingWarning });
  if (!key) {
    if (manualPlan !== 'starter') return manualFallback('Plano atribuído confirmado. Os pagamentos ainda não estão configurados.');
    throw new Error('Os pagamentos ainda não estão configurados.');
  }
  try {
    const customer = await findCustomer(auth.user.email, context.userId, key);
    const subscription = customer ? await findSubscription(customer.id, context.userId, key) : undefined;
    const end = subscription?.items.data[0]?.current_period_end;
    return { plan: effectivePlan(manualPlan, Boolean(subscription)), subscribed: Boolean(subscription), subscriptionEnd: end ? new Date(end * 1000).toISOString() : null, cancelling: subscription?.cancel_at_period_end || false, billingWarning: '' };
  } catch (error) {
    if (manualPlan !== 'starter') return manualFallback('Plano atribuído confirmado. Não foi possível verificar a assinatura paga no Stripe.');
    throw error;
  }
}

export const checkBilling = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => resolveBilling(context));

export const openBilling = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { origin: string; portal?: boolean }) => {
    const origin = billingReturnOrigin(data.origin);
    return { origin, portal: Boolean(data.portal) };
  })
  .handler(async ({ data, context }) => {
    const key = process.env['STRIPE_LIVE_API_KEY'] || process.env['STRIPE_SECRET_KEY'];
    if (!key) throw new Error('Os pagamentos ainda não estão configurados.');
    const { data: auth } = await context.supabase.auth.getUser();
    if (!auth.user?.email) throw new Error('Inicia sessão para assinar.');
    let customer = await findCustomer(auth.user.email, context.userId, key);
    if (!customer && !data.portal) {
      customer = await stripeRequest<StripeCustomer>('customers', key, new URLSearchParams({ email: auth.user.email, 'metadata[boss_user_id]': context.userId }));
    }
    if (!customer) throw new Error('Ainda não tens uma assinatura para gerir.');
    const existing = await findSubscription(customer.id, context.userId, key);
    if (data.portal || existing) {
      const session = await stripeRequest<{ url: string }>('billing_portal/sessions', key, new URLSearchParams({ customer: customer.id, return_url: `${data.origin}/?billing=return` }));
      return { url: session.url };
    }
    const session = await stripeRequest<{ url: string }>('checkout/sessions', key, new URLSearchParams({
      customer: customer.id, mode: 'subscription', 'line_items[0][price]': PRO_PRICE_ID, 'line_items[0][quantity]': '1',
      client_reference_id: context.userId, 'subscription_data[metadata][boss_user_id]': context.userId,
      success_url: `${data.origin}/?billing=success`, cancel_url: `${data.origin}/?billing=cancel`,
    }));
    return { url: session.url };
  });