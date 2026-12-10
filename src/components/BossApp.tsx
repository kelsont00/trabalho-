import bossLogo from '@/assets/boss_logo.png.asset.json';
import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import LandingPage from '@/components/LandingPage';
import ChatView from '@/components/ChatView';
import SlidesView from '@/components/SlidesView';
import SitesView from '@/components/SitesView';
import PlansView from '@/components/PlansView';
import AdminView from '@/components/AdminView';
import WorkspaceView from '@/components/WorkspaceView';
import { Button } from '@/components/ui/button';
import { useBilling } from '@/lib/use-billing';
import { supabase } from '@/integrations/supabase/client';
import JarvisCore from '@/components/JarvisCore';
import { MessageSquare, Presentation, BadgeEuro, ShieldCheck, Globe, LogOut, Menu, X, SquarePen, Gem } from 'lucide-react';

type View = 'chat' | 'slides' | 'sites' | 'plans' | 'admin';

function MainApp() {
  const { profile, loading, signOut } = useAuth();
  const [view, setViewState] = useState<View>('chat');
  const setView = (v: View) => { setViewState(v); localStorage.setItem('boss-view', v); };
  useEffect(() => {
    const saved = localStorage.getItem('boss-view');
    if (saved === 'chat' || saved === 'slides' || saved === 'sites' || saved === 'plans' || saved === 'admin') setViewState(saved);
    else if (saved === 'images') localStorage.setItem('boss-view', 'chat');
  }, []);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [newChatSignal, setNewChatSignal] = useState(0);
  const billing = useBilling(profile?.id);

  useEffect(() => {
    if (profile && new URLSearchParams(window.location.search).has('billing')) setView('plans');
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    supabase.rpc('has_role', { _user_id: profile.id, _role: 'admin' }).then(({ data }) => setIsAdmin(!!data));
  }, [profile]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050a14] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4"><JarvisCore size={64} /><div className="flex gap-2"><span className="skeleton h-2 w-16 rounded-full" /><span className="skeleton h-2 w-24 rounded-full" /><span className="skeleton h-2 w-10 rounded-full" /></div></div>
      </div>
    );
  }

  if (!profile) {
    return <LandingPage />;
  }

  const navigation = [
    ['chat', 'Perguntar', MessageSquare],
    ['slides', 'Slides', Presentation],
    ['sites', 'Sites', Globe],
    ['plans', 'Planos', BadgeEuro],
    ...(isAdmin ? [['admin', 'Admin', ShieldCheck] as const] : []),
  ] as const;

  return (
    <div className="theme-dark boss-shell page-enter flex h-dvh overflow-hidden bg-boss-canvas text-boss-text">
      {mobileMenuOpen && <div className="fixed inset-0 z-40 bg-boss-overlay lg:hidden" onClick={() => setMobileMenuOpen(false)} />}
      <aside className={`${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-boss-line boss-sidebar p-4 transition-transform lg:static lg:translate-x-0`}>
        <div className="mb-6 flex items-center justify-between">
          <Button variant="ghost" onClick={() => { setView('chat'); setMobileMenuOpen(false); }} className="h-auto gap-3 p-0 hover:bg-transparent" title="Voltar ao início">
            <span className="boss-orb !m-0 !size-8" aria-hidden="true" />
            <img src={bossLogo.url} alt="BOSS" className="h-6 w-auto" />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Fechar menu" onClick={() => setMobileMenuOpen(false)} className="lg:hidden"><X /></Button>
        </div>
        <Button variant="boss" onClick={() => { setView('chat'); setNewChatSignal((n) => n + 1); setMobileMenuOpen(false); }} className="mb-6 h-11 w-full justify-start gap-3 rounded-xl px-4"><SquarePen className="size-4" /> Nova conversa</Button>
        <p className="mb-2 px-3 text-xs font-medium text-boss-muted">ÁREA DE TRABALHO</p>
        <nav className="space-y-1.5" aria-label="Navegação principal">
          {navigation.map(([target, label, Icon]) => (
            <Button key={target} variant="ghost" onClick={() => { setView(target); setMobileMenuOpen(false); }} aria-current={view === target ? 'page' : undefined}
              className={`h-11 w-full justify-start gap-3 px-3 ${view === target ? 'bg-boss-control text-boss-control-foreground' : 'text-boss-muted hover:bg-boss-raised hover:text-boss-text'}`}>
              <Icon className="size-4" />{label}
            </Button>
          ))}
        </nav>
        {billing.plan === 'starter' && (
          <div className="mt-auto mb-4 rounded-2xl border border-boss-line bg-boss-raised p-4">
            <p className="flex items-center gap-2 font-semibold"><Gem className="size-4 text-boss-control-foreground" /> Passar a Pro</p>
            <p className="mt-2 text-sm text-boss-muted">Limites superiores e ferramentas avançadas da BOSS.</p>
            <Button variant="boss" onClick={() => { setView('plans'); setMobileMenuOpen(false); }} className="mt-3 w-full rounded-xl">Ver planos</Button>
          </div>
        )}
        <div className={`${billing.plan === 'starter' ? '' : 'mt-auto'} border-t border-boss-line pt-4`}>
          <div className="flex min-w-0 items-center gap-3 px-1">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-boss-raised text-sm font-semibold text-boss-text">{profile.name?.slice(0, 1).toUpperCase() || 'B'}</span>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{profile.name}</p><p className="mt-0.5 text-xs capitalize text-boss-muted">Plano {billing.plan}</p></div>
            <Button variant="ghost" size="icon" onClick={signOut} title="Sair da conta" aria-label="Sair da conta" className="shrink-0 text-boss-muted hover:text-destructive"><LogOut /></Button>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-boss-line px-4 md:px-8">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(true)} aria-label="Abrir menu" aria-expanded={mobileMenuOpen} className="lg:hidden"><Menu /></Button>
            <span className="text-sm text-boss-muted">BOSS <span className="mx-2 text-boss-line">/</span> <span className="font-medium text-boss-text">{navigation.find(([target]) => target === view)?.[1]}</span></span>
          </div>
        </header>
        <main className="relative min-h-0 flex-1 overflow-hidden">
          <WorkspaceView active={view === 'chat'}><ChatView newChatSignal={newChatSignal} /></WorkspaceView>
          <WorkspaceView active={view === 'slides'}><SlidesView /></WorkspaceView>
          <WorkspaceView active={view === 'sites'}><SitesView plan={billing.plan} onUpgrade={() => setView('plans')} /></WorkspaceView>
          {isAdmin && <WorkspaceView active={view === 'admin'}><AdminView onPlanChanged={billing.refreshBilling} /></WorkspaceView>}
          <WorkspaceView active={view === 'plans' || (view === 'admin' && !isAdmin)}><PlansView currentPlan={billing.plan} subscribed={billing.subscribed} subscriptionEnd={billing.subscriptionEnd} cancelling={billing.cancelling} billingError={billing.billingError} checking={billing.checking} checkedAt={billing.checkedAt} refreshBilling={billing.refreshBilling} /></WorkspaceView>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
