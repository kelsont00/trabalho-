import bossLogo from '@/assets/boss_logo.png.asset.json';
import { useState } from 'react';
import workspaceAsset from '@/assets/boss-workspace.asset.json';
const workspaceImage = workspaceAsset.url;
import { Button } from '@/components/ui/button';
import { ArrowRight, Check, ChevronDown, MessageSquare, Sparkles, X, Send, Building2, ShoppingBag, Stethoscope, Headphones, Moon, Sun, Linkedin, Twitter, Menu } from 'lucide-react';
import JarvisCore from '@/components/JarvisCore';
import AuthScreen from '@/components/AuthScreen';

interface DemoMessage {
  role: 'user' | 'assistant';
  text: string;
}

const useCases = [
  { icon: ShoppingBag, title: 'E-commerce', text: 'Responde a dúvidas, recomenda produtos e acompanha encomendas 24/7.', color: 'cyan' },
  { icon: Building2, title: 'Imobiliário', text: 'Qualifica leads, agenda visitas e encontra o imóvel certo em segundos.', color: 'blue' },
  { icon: Stethoscope, title: 'Clínicas', text: 'Facilita marcações, responde a perguntas e reduz chamadas repetitivas.', color: 'teal' },
  { icon: Headphones, title: 'Apoio técnico', text: 'Resolve problemas no primeiro contacto com respostas claras e rápidas.', color: 'sky' },
];

const faqs = [
  ['Preciso de saber programar?', 'Não. O BOSS foi pensado para ser simples: fazes perguntas em linguagem natural e ele trata do resto.'],
  ['O BOSS pesquisa informação atual?', 'Sim. O assistente pesquisa no Google antes de responder quando a pergunta precisa de informação recente.'],
  ['Posso criar apresentações e imagens?', 'Sim. A tua área inclui chat inteligente, criação de slides e geração de imagens.'],
  ['Os meus dados ficam privados?', 'Sim. Cada conta vê apenas as suas conversas, pesquisas, apresentações e imagens.'],
];

export default function LandingPage() {
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoInput, setDemoInput] = useState('');
  const [demoMessages, setDemoMessages] = useState<DemoMessage[]>([
    { role: 'assistant', text: 'Olá. Sou o BOSS. Como posso ajudar?' },
  ]);
  const [onboardingStep, setOnboardingStep] = useState<number | null>(null);
  const [onboarding, setOnboarding] = useState({ company: '', goal: '', email: '' });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [legalPage, setLegalPage] = useState<'privacy' | 'terms' | null>(null);

  const openSignup = () => {
    setAuthMode('signup');
    setShowAuth(true);
  };

  const sendDemo = () => {
    const text = demoInput.trim();
    if (!text) return;
    const lower = text.toLowerCase();
    const response = lower.includes('preço') || lower.includes('plano')
      ? 'Podes começar gratuitamente. Para desbloquear mais capacidade, consulta os planos abaixo.'
      : lower.includes('slide') || lower.includes('apresentação')
        ? 'Posso criar uma apresentação completa a partir de um tema. Depois de criares a tua conta, encontras essa opção no painel.'
        : 'Consigo ajudar com pesquisa, respostas, imagens e apresentações. Cria uma conta para experimentar todas as funções.';
    setDemoMessages((previous) => [...previous, { role: 'user', text }, { role: 'assistant', text: response }]);
    setDemoInput('');
  };

  const nextOnboarding = () => {
    if (onboardingStep === 3) {
      openSignup();
      setOnboardingStep(null);
      return;
    }
    setOnboardingStep((step) => (step ?? 0) + 1);
  };

  return (
    <div className="landing-dark boss-landing min-h-screen bg-boss-canvas text-boss-text transition-colors">
      <header className="sticky top-0 z-40 border-b border-cyan-500/15 bg-[#050a14]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 lg:px-8">
          <a href="#inicio" className="flex items-center gap-3">
            <img src={bossLogo.url} alt="BOSS" className="h-6 w-auto" />
          </a>
          <nav className="hidden items-center gap-7 text-sm text-slate-400 md:flex">
            <a href="#solucoes" className="transition hover:text-cyan-300">Soluções</a>
            <a href="#precos" className="transition hover:text-cyan-300">Preços</a>
            <a href="#faq" className="transition hover:text-cyan-300">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => { setAuthMode('login'); setShowAuth(true); }} className="hidden rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:text-cyan-300 sm:block">Entrar</Button>
            <Button variant="ghost" onClick={openSignup} className="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300">Testar grátis</Button>
            <Button variant="ghost" onClick={() => setMobileNavOpen((value) => !value)} className="rounded-lg p-2 text-slate-400 transition hover:bg-cyan-500/10 hover:text-cyan-300 md:hidden" aria-label={mobileNavOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={mobileNavOpen}>
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
        {mobileNavOpen && <nav className="border-t border-cyan-500/10 bg-[#07101d]/95 px-5 py-3 md:hidden" aria-label="Navegação principal">
          {[['#solucoes', 'Soluções'], ['#precos', 'Preços'], ['#faq', 'FAQ']].map(([href, label]) => <a key={href} href={href} onClick={() => setMobileNavOpen(false)} className="block rounded-xl px-3 py-3 text-sm text-slate-300 transition hover:bg-cyan-500/10 hover:text-cyan-300">{label}</a>)}
        </nav>}
      </header>

      <main>
        <section id="inicio" className="boss-intro relative isolate overflow-hidden">
          <img src={workspaceImage} width={1536} height={1024} alt="Espaço criativo com um site num monitor" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <div className="boss-intro-shade absolute inset-0 -z-10" />
          <div className="mx-auto flex min-h-[620px] max-w-7xl flex-col justify-center px-5 py-16 lg:px-8">
            <p className="mb-5 text-sm font-medium text-boss-action">A tua área de criação</p>
            <h1 className="text-6xl font-semibold leading-none text-boss-on-photo sm:text-7xl">BOSS<span className="text-boss-action">.</span></h1>
            <p className="mt-6 max-w-md text-xl leading-relaxed text-boss-on-photo">Uma ideia. Infinitas possibilidades.</p>
            <p className="mt-4 max-w-md text-base leading-relaxed text-boss-photo-muted">Pesquisa, conversa e dá forma às tuas ideias com inteligência artificial.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="boss" size="lg" onClick={openSignup} className="h-12 gap-3">Começar grátis <ArrowRight /></Button>
              <Button variant="boss-outline" size="lg" onClick={() => setDemoOpen(true)} className="h-12 border-boss-photo-muted text-boss-on-photo">Ver demonstração <MessageSquare /></Button>
            </div>
            <p className="mt-5 flex items-center gap-2 text-xs text-boss-photo-muted"><Check className="size-3.5" /> Sem cartão de crédito</p>
          </div>
        </section>

        <section id="solucoes" className="border-y border-cyan-500/10 bg-[#07101d]/60 px-5 py-20 lg:px-8">
          <div className="mx-auto max-w-7xl"><div className="mb-10 max-w-2xl"><p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-cyan-400">Feito para avançar</p><h2 className="text-3xl font-bold text-white sm:text-4xl">Uma inteligência para cada desafio.</h2><p className="mt-4 text-slate-400">De tarefas repetitivas a decisões importantes, o BOSS dá-te clareza e velocidade.</p></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{useCases.map(({ icon: Icon, title, text }) => <div key={title} className="group rounded-2xl border border-cyan-500/15 bg-[#0a1424]/60 p-6 transition duration-300 hover:-translate-y-1 hover:border-cyan-400/40 hover:shadow-xl hover:shadow-cyan-500/10"><div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300 transition group-hover:bg-cyan-400/20"><Icon className="h-5 w-5" /></div><h3 className="mb-2 font-semibold text-white">{title}</h3><p className="text-sm leading-relaxed text-slate-500">{text}</p></div>)}</div></div>
        </section>

        <section id="precos" className="px-5 py-20 lg:px-8"><div className="mx-auto max-w-7xl"><div className="mx-auto mb-12 max-w-2xl text-center"><p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-cyan-400">Planos simples</p><h2 className="text-3xl font-bold text-white sm:text-4xl">Começa grátis. Cresce quando quiseres.</h2><p className="mt-4 text-slate-400">Escolhe o nível certo para o teu ritmo de trabalho.</p></div><div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-3">{[{ name: 'Starter', price: '0€', text: 'Para experimentar o essencial', features: ['Chat inteligente', 'Pesquisas no Google', 'Histórico pessoal'] }, { name: 'Pro', price: '19€', text: 'Para quem quer produzir mais', features: ['Tudo do Starter', 'Slides e imagens IA', 'Mais capacidade diária'], popular: true }, { name: 'Enterprise', price: 'Sob consulta', text: 'Para equipas e operações', features: ['Tudo do Pro', 'Fluxos personalizados', 'Suporte prioritário'] }].map((plan) => <div key={plan.name} className={`relative rounded-2xl border p-7 ${plan.popular ? 'border-cyan-400 bg-cyan-400/10 shadow-xl shadow-cyan-500/10' : 'border-cyan-500/15 bg-[#0a1424]/60'}`}>{plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-cyan-400 px-3 py-1 text-xs font-bold text-slate-950">MAIS POPULAR</div>}<h3 className="font-semibold text-cyan-200">{plan.name}</h3><p className="mt-3 text-3xl font-bold text-white">{plan.price}<span className="text-sm font-normal text-slate-500">{plan.price !== '0€' && plan.price !== 'Sob consulta' ? ' / mês' : ''}</span></p><p className="mt-2 text-sm text-slate-500">{plan.text}</p><ul className="my-7 space-y-3">{plan.features.map((feature) => <li key={feature} className="flex items-center gap-2 text-sm text-slate-300"><Check className="h-4 w-4 text-cyan-400" />{feature}</li>)}</ul><Button variant="ghost" onClick={openSignup} className={`w-full rounded-xl py-3 text-sm font-semibold transition ${plan.popular ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300' : 'border border-cyan-400/30 text-cyan-200 hover:bg-cyan-400/10'}`}>{plan.name === 'Enterprise' ? 'Falar connosco' : 'Começar agora'}</Button></div>)}</div></div></section>

        <section id="faq" className="border-t border-cyan-500/10 bg-[#07101d]/60 px-5 py-20 lg:px-8"><div className="mx-auto grid max-w-5xl gap-12 lg:grid-cols-[.8fr_1.2fr]"><div><p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-cyan-400">FAQ</p><h2 className="text-3xl font-bold text-white">Tudo claro antes de começares.</h2><p className="mt-4 text-slate-400">Ainda tens dúvidas? O BOSS está aqui para esclarecer.</p></div><div className="space-y-3">{faqs.map(([question, answer], index) => <div key={question} className="rounded-xl border border-cyan-500/15 bg-[#0a1424]/60"><Button variant="ghost" onClick={() => setOpenFaq(openFaq === index ? null : index)} className="flex w-full items-center justify-between px-5 py-4 text-left font-medium text-slate-200"><span>{question}</span><ChevronDown className={`h-4 w-4 text-cyan-400 transition ${openFaq === index ? 'rotate-180' : ''}`} /></Button>{openFaq === index && <p className="px-5 pb-5 text-sm leading-relaxed text-slate-500">{answer}</p>}</div>)}</div></div></section>
      </main>

      <footer className="border-t border-cyan-500/10 px-5 py-8 lg:px-8"><div className="mx-auto flex max-w-7xl flex-col gap-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><JarvisCore size={28} /><span>© 2026 BOSS PT</span></div><div className="flex flex-wrap items-center justify-center gap-5"><Button variant="ghost" onClick={() => setLegalPage('privacy')} className="transition hover:text-cyan-300">Política de privacidade</Button><Button variant="ghost" onClick={() => setLegalPage('terms')} className="transition hover:text-cyan-300">Termos de uso</Button><a href="mailto:hello@jarvis.pt" className="transition hover:text-cyan-300">Contacto</a><a href="#" aria-label="LinkedIn" className="transition hover:text-cyan-300"><Linkedin className="h-4 w-4" /></a><a href="#" aria-label="Twitter" className="transition hover:text-cyan-300"><Twitter className="h-4 w-4" /></a></div></div></footer>

      <Button variant="ghost" onClick={() => setDemoOpen((value) => !value)} className="fixed bottom-5 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-cyan-400 text-slate-950 shadow-xl shadow-cyan-500/30 transition hover:scale-105 hover:bg-cyan-300"><MessageSquare className="h-6 w-6" /></Button>
      {demoOpen && <div className="fixed bottom-24 right-5 z-30 flex w-[min(360px,calc(100vw-40px))] flex-col overflow-hidden rounded-2xl border border-cyan-400/30 bg-[#0a1424] shadow-2xl shadow-cyan-500/20"><div className="flex items-center justify-between border-b border-cyan-500/15 px-4 py-3"><div className="flex items-center gap-2"><JarvisCore size={28} /><div><p className="text-sm font-semibold text-cyan-200">Fala com o BOSS</p><p className="font-mono text-[10px] text-emerald-400">DEMO ONLINE</p></div></div><Button variant="ghost" onClick={() => setDemoOpen(false)} className="text-slate-500 hover:text-white"><X className="h-4 w-4" /></Button></div><div className="max-h-72 space-y-3 overflow-y-auto p-4">{demoMessages.map((message, index) => <div key={`${message.text}-${index}`} className={`max-w-[88%] rounded-xl p-3 text-sm ${message.role === 'user' ? 'ml-auto bg-cyan-400/15 text-cyan-100' : 'border border-cyan-500/15 text-slate-300'}`}>{message.text}</div>)}</div><div className="flex gap-2 border-t border-cyan-500/15 p-3"><input value={demoInput} onChange={(event) => setDemoInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') sendDemo(); }} placeholder="Escreve uma pergunta..." className="min-w-0 flex-1 rounded-lg border border-cyan-500/20 bg-[#050a14] px-3 py-2 text-sm text-white outline-none focus:border-cyan-400" /><Button variant="ghost" onClick={sendDemo} className="rounded-lg bg-cyan-400 p-2 text-slate-950 hover:bg-cyan-300"><Send className="h-4 w-4" /></Button></div></div>}

      {onboardingStep !== null && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02050b]/80 p-4 backdrop-blur-sm"><div className="w-full max-w-md rounded-2xl border border-cyan-400/30 bg-[#0a1424] p-7 shadow-2xl"><div className="mb-6 flex items-center justify-between"><div><p className="font-mono text-xs text-cyan-400">CONFIGURAÇÃO {onboardingStep}/3</p><h3 className="mt-1 text-xl font-bold text-white">Vamos preparar o BOSS</h3></div><Button variant="ghost" onClick={() => setOnboardingStep(null)} className="text-slate-500 hover:text-white"><X className="h-5 w-5" /></Button></div><div className="mb-7 h-1 rounded-full bg-slate-800"><div className="h-1 rounded-full bg-cyan-400 transition-all" style={{ width: `${(onboardingStep / 3) * 100}%` }} /></div>{onboardingStep === 1 && <label className="block text-sm text-slate-300">Qual é o nome da tua empresa?<input value={onboarding.company} onChange={(event) => setOnboarding({ ...onboarding, company: event.target.value })} className="jarvis-input mt-2 w-full" placeholder="Ex: Acme Studio" /></label>}{onboardingStep === 2 && <label className="block text-sm text-slate-300">Qual é o teu principal objetivo?<textarea value={onboarding.goal} onChange={(event) => setOnboarding({ ...onboarding, goal: event.target.value })} className="jarvis-input mt-2 w-full resize-none" rows={3} placeholder="Ex: responder mais depressa aos clientes" /></label>}{onboardingStep === 3 && <label className="block text-sm text-slate-300">Qual é o teu melhor email?<input type="email" value={onboarding.email} onChange={(event) => setOnboarding({ ...onboarding, email: event.target.value })} className="jarvis-input mt-2 w-full" placeholder="tu@empresa.pt" /></label>}<Button variant="ghost" onClick={nextOnboarding} className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 py-3 font-semibold text-slate-950 hover:bg-cyan-300">{onboardingStep === 3 ? 'Criar a minha conta' : 'Continuar'} <ArrowRight className="h-4 w-4" /></Button></div></div>}

      {showAuth && <div className="fixed inset-0 z-50 overflow-y-auto bg-[#02050b]/90 p-4 backdrop-blur-sm"><Button variant="ghost" onClick={() => setShowAuth(false)} className="fixed right-5 top-5 z-[60] rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></Button><AuthScreen initialMode={authMode} initialName={onboarding.company} initialEmail={onboarding.email} onClose={() => setShowAuth(false)} /></div>}
      {legalPage && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02050b]/80 p-4 backdrop-blur-sm"><div className="w-full max-w-lg rounded-2xl border border-cyan-400/20 bg-[#0a1424] p-7 shadow-2xl"><div className="flex items-center justify-between"><h2 className="text-xl font-bold text-white">{legalPage === 'privacy' ? 'Política de privacidade' : 'Termos de uso'}</h2><Button variant="ghost" onClick={() => setLegalPage(null)} className="rounded-lg p-2 text-slate-500 transition hover:bg-white/10 hover:text-white" aria-label="Fechar"><X className="h-5 w-5" /></Button></div><p className="mt-5 text-sm leading-relaxed text-slate-400">{legalPage === 'privacy' ? 'Tratamos os teus dados apenas para disponibilizar a conta, o histórico e as ferramentas do BOSS. Não vendemos os teus dados e cada conta fica isolada das restantes.' : 'Ao utilizar o BOSS, aceitas utilizá-lo de forma responsável. As respostas geradas devem ser revistas antes de serem usadas em decisões importantes.'}</p><Button variant="ghost" onClick={() => setLegalPage(null)} className="mt-6 w-full rounded-xl bg-cyan-400 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300">Fechar</Button></div></div>}
    </div>
  );
}
