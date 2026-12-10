import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Check, Crown, MessageSquare, Sparkles, Zap, CreditCard, RefreshCw, LoaderCircle, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { openBilling } from '@/lib/billing.functions';

const plans = [
  {
    name: 'Starter',
    price: '0€',
    period: 'para sempre',
    description: 'Para começares a explorar o essencial do BOSS.',
    icon: Zap,
    features: ['Chat inteligente', 'Pesquisas atuais', 'Histórico pessoal', 'Suporte por email'],
    action: 'Plano atual',
  },
  {
    name: 'Pro',
    price: '19€',
    period: 'por mês',
    description: 'Para quem quer produzir mais todos os dias.',
    icon: Sparkles,
    features: ['Tudo do Starter', 'Imagens e apresentações IA', 'Mais capacidade diária', 'Respostas prioritárias'],
    action: 'Assinar Pro',
    popular: true,
  },
  {
    name: 'Enterprise',
    price: 'Sob consulta',
    period: 'feito à medida',
    description: 'Para equipas que precisam de escala e controlo.',
    icon: Crown,
    features: ['Tudo do Pro', 'Fluxos personalizados', 'Onboarding dedicado', 'Suporte prioritário'],
    action: 'Falar com a equipa',
  },
];

export default function PlansView({ currentPlan = 'starter', subscribed = false, subscriptionEnd, cancelling = false, billingError = '', checking = false, checkedAt = null, refreshBilling }: { currentPlan?: string; subscribed?: boolean; subscriptionEnd?: string | null; cancelling?: boolean; billingError?: string; checking?: boolean; checkedAt?: Date | null; refreshBilling?: () => Promise<void> }) {
  const open = useServerFn(openBilling);
  const [busy, setBusy] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const pay = async (portal = false) => {
    setBusy(true);
    setError('');
    setCheckoutUrl(null);
    try {
      const result = await open({ data: { origin: window.location.origin, portal } });
      setCheckoutUrl(result.url);
      window.open(result.url, '_blank', 'noopener,noreferrer');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível abrir o pagamento.');
    } finally { setBusy(false); }
  };
  const planLabel = currentPlan === 'enterprise' ? 'Enterprise' : currentPlan === 'pro' ? 'Pro' : 'Starter';
  return (
    <section className="plans-workspace h-full overflow-y-auto px-5 py-10 md:px-10 md:py-14">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div><p className="mb-3 text-xs font-medium uppercase tracking-widest text-boss-control-foreground">BOSS / Conta</p><h1 className="text-3xl font-semibold text-plan-text">Planos e assinatura</h1><p className="mt-3 text-sm text-plan-muted">O teu espaço, ao teu ritmo.</p></div>
          <span className="flex items-center gap-2 text-sm text-plan-muted"><ShieldCheck className="h-4 w-4 text-boss-control-foreground" />Pagamento seguro com Stripe</span>
        </header>

        <div className="mb-10 border-y border-plan-border py-6">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div><p className="mb-1 text-xs text-plan-muted">Plano atual</p><p className="text-xl font-semibold text-plan-text">BOSS {planLabel}</p>
              <p className="mt-2 text-sm text-plan-muted">{subscribed ? subscriptionEnd ? `${cancelling ? 'Termina' : 'Renova'} em ${new Date(subscriptionEnd).toLocaleDateString('pt-PT')}` : 'Assinatura ativa' : currentPlan === 'starter' ? 'Sem assinatura paga ativa' : 'Plano atribuído pelo administrador'}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="boss-outline" disabled={checking} aria-busy={checking} onClick={() => { void refreshBilling?.(); }}><RefreshCw className={checking ? 'animate-spin' : ''} />{checking ? 'A verificar…' : 'Verificar assinatura'}</Button>
              {subscribed && <Button variant="boss-outline" disabled={busy} onClick={() => { void pay(true); }}><CreditCard />Gerir assinatura</Button>}
            </div>
          </div>
          <div className="mt-4 min-h-5 text-xs" role="status" aria-live="polite">
            {checking ? <span className="text-plan-muted">A consultar o estado da tua assinatura…</span> : billingError ? <span className="text-destructive">{billingError}</span> : checkedAt ? <span className="flex items-center gap-1.5 text-plan-muted"><Check className="h-3.5 w-3.5 text-boss-control-foreground" />{`Verificado às ${checkedAt.toLocaleTimeString('pt-PT')} · ${subscribed ? 'Assinatura Pro confirmada' : 'Plano atualizado'}`}</span> : null}
          </div>
        </div>
        {error && <p role="alert" className="mb-5 text-sm text-destructive">{error}</p>}
        {checkoutUrl && <div className="mb-6"><Button variant="boss" asChild><a href={checkoutUrl} target="_blank" rel="noopener noreferrer"><ArrowUpRight />Continuar no Stripe</a></Button></div>}
        <div className="grid gap-4 lg:grid-cols-3">
          {plans.map(({ name, price, period, description, icon: Icon, features, action, popular }) => (
            <article key={name} className={`flex flex-col rounded-lg border bg-plan-surface p-6 ${popular ? 'border-boss-control-border' : 'border-plan-border'}`}>
              <div className="mb-7 flex h-6 items-center justify-between"><Icon className="h-5 w-5 text-boss-control-foreground" /><span className="text-xs font-medium text-boss-control-foreground">{name.toLowerCase() === currentPlan ? 'Plano atual' : popular ? 'Mais popular' : ''}</span></div>
              <h2 className="text-lg font-semibold text-plan-text">{name}</h2>
              <p className="mt-2 min-h-12 text-sm leading-relaxed text-plan-muted">{description}</p>
              <div className="my-6"><p className="text-3xl font-semibold text-plan-text">{price}</p><p className="mt-2 text-xs text-plan-muted">{period}</p></div>
              <Button disabled={busy || name.toLowerCase() === currentPlan || name === 'Starter'} variant={popular ? 'boss' : 'boss-outline'} className="h-10 w-full" onClick={() => { if (name === 'Pro') void pay(); else if (name === 'Enterprise') window.location.href = 'mailto:kelsonteixeira93@gmail.com?subject=BOSS%20Enterprise'; }}>{busy && name === 'Pro' ? <LoaderCircle className="animate-spin" /> : name === 'Enterprise' ? <MessageSquare /> : name === 'Pro' ? <CreditCard /> : null}{name.toLowerCase() === currentPlan ? 'Plano atual' : name === 'Starter' ? 'Plano gratuito' : action}</Button>
              <ul className="mt-7 flex-1 space-y-3 border-t border-plan-border pt-6">{features.map(feature => <li key={feature} className="flex items-start gap-2.5 text-sm text-plan-muted"><Check className="mt-0.5 h-4 w-4 shrink-0 text-boss-control-foreground" />{feature}</li>)}</ul>
            </article>
          ))}
        </div>
        <footer className="mt-7 flex flex-wrap justify-between gap-3 text-xs text-plan-muted"><span>Starter gratuito · Pro com cobrança mensal</span><span>BOSS — Assistente IA</span></footer>
      </div>
    </section>
  );
}
