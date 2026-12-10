import { useEffect, useState } from 'react';
import { bossFetch } from '@/lib/boss-api';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import workspaceAsset from '@/assets/boss-workspace.asset.json';
const workspaceImage = workspaceAsset.url;
import { Globe, Download, Loader2, Lock, ArrowUpRight, Send, Rocket, Copy, RotateCcw, FolderOpen, Trash2 } from 'lucide-react';

export default function SitesView({ plan, onUpgrade }: { plan: string; onUpgrade: () => void }) {
  const { profile } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [html, setHtml] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [siteId, setSiteId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isPro = plan === 'pro' || plan === 'enterprise';
  type Project = { id: string; name: string; html: string; history: string[]; site_id: string | null; updated_at: string };
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState<string | null>(null);

  useEffect(() => {
    if (!isPro || !profile) return;
    supabase.from('site_projects').select('id,name,html,history,site_id,updated_at').order('updated_at', { ascending: false })
      .then(({ data }) => setProjects((data as Project[]) || []));
  }, [isPro, profile?.id]);

  const saveProject = async (patch: Partial<Project>, id = projectId) => {
    if (!profile) return id;
    const row = { ...patch, updated_at: new Date().toISOString() };
    const { data } = id
      ? await supabase.from('site_projects').update(row).eq('id', id).select('id,name,html,history,site_id,updated_at').single()
      : await supabase.from('site_projects').insert({ ...row, user_id: profile.id }).select('id,name,html,history,site_id,updated_at').single();
    if (!data) return id;
    const p = data as Project;
    setProjects((list) => [p, ...list.filter((x) => x.id !== p.id)]);
    setProjectId(p.id);
    return p.id;
  };

  const openProject = (p: Project) => { setProjectId(p.id); setHtml(p.html); setHistory(p.history || []); setSiteId(p.site_id); setPrompt(''); setError(null); };
  const removeProject = async (id: string) => {
    await supabase.from('site_projects').delete().eq('id', id);
    setProjects((l) => l.filter((x) => x.id !== id));
    if (id === projectId) reset();
  };

  const projectList = (compact: boolean) => projects.length > 0 && (
    <div className={compact ? 'space-y-2' : 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3'}>
      {projects.map((p) => (
        <div key={p.id} className={`group relative overflow-hidden rounded-lg border bg-boss-raised transition hover:border-boss-action ${p.id === projectId ? 'border-boss-action' : 'border-boss-line'}`}>
          <button onClick={() => openProject(p)} className="block w-full text-left" title="Continuar a personalizar">
            <div className={`relative w-full overflow-hidden bg-boss-preview ${compact ? 'h-20' : 'h-36'}`}>
              <iframe title={p.name} srcDoc={p.html} sandbox="" tabIndex={-1} className="pointer-events-none absolute left-0 top-0 h-[400%] w-[400%] origin-top-left scale-25 border-0" />
            </div>
            <div className="flex items-center gap-2 px-3 py-2">
              <FolderOpen className="size-3.5 shrink-0 text-boss-action" />
              <span className="truncate text-sm text-boss-text">{p.name}</span>
            </div>
          </button>
          <button onClick={() => removeProject(p.id)} aria-label="Apagar projeto" title="Apagar projeto" className="absolute right-1.5 top-1.5 hidden rounded-md bg-boss-surface p-1.5 text-boss-muted hover:text-destructive group-hover:block"><Trash2 className="size-3.5" /></button>
        </div>
      ))}
    </div>
  );

  if (!isPro) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="jarvis-panel max-w-md p-8 text-center">
          <Lock className="mx-auto mb-4 h-8 w-8 text-boss-action" />
          <h2 className="mb-2 text-xl font-semibold text-boss-text">Criador de sites</h2>
          <p className="mb-6 text-sm text-boss-muted">Disponível apenas no plano Pro.</p>
          <Button variant="boss" onClick={onUpgrade}>Ver planos <ArrowUpRight /></Button>
        </div>
      </div>
    );
  }

  const generate = async () => {
    const text = prompt.trim();
    if (!text || busy) return;
    setBusy(true); setError(null);
    const res = await bossFetch('boss-site', { body: JSON.stringify({ prompt: text, current: html }) });
    const data = await res.json();
    if (res.ok && data.html) {
      const nextHistory = [...history, text];
      setHtml(data.html); setHistory(nextHistory); setPrompt('');
      await saveProject(projectId ? { html: data.html, history: nextHistory } : { html: data.html, history: nextHistory, name: text.slice(0, 50) });
    } else setError(data.error || 'Não foi possível criar o site.');
    setBusy(false);
  };

  const publish = async () => {
    if (!profile || publishing) return;
    setPublishing(true); setError(null);
    const { data, error: err } = siteId
      ? await supabase.from('published_sites').update({ html, updated_at: new Date().toISOString() }).eq('id', siteId).select('id').single()
      : await supabase.from('published_sites').insert({ html, user_id: profile.id }).select('id').single();
    if (err || !data) setError('Não foi possível publicar o site.'); else { setSiteId(data.id); await saveProject({ site_id: data.id, html }); }
    setPublishing(false);
  };

  const publicUrl = siteId ? `${window.location.origin}/s/${siteId}` : '';
  const copy = async () => { await navigator.clipboard.writeText(publicUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); };

  const download = () => {
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const a = document.createElement('a'); a.href = url; a.download = 'site.html'; a.click(); URL.revokeObjectURL(url);
  };

  const reset = () => { setProjectId(null); setHtml(''); setHistory([]); setSiteId(null); setPrompt(''); setError(null); };

  if (!html) {
    return (
      <div className="flex h-full flex-col gap-4 overflow-y-auto p-4 md:p-6">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
          <div className="mb-2 pt-3"><p className="mb-2 text-xs font-medium text-boss-action">BOSS STUDIO</p><h2 className="text-3xl font-semibold text-boss-text">Criador de sites</h2></div>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} className="jarvis-input resize-none" placeholder="Descreve o site (ex.: site para uma pastelaria em Lisboa)..." />
          <div className="flex flex-wrap gap-2">
            {['Pastelaria em Lisboa', 'Portefólio de fotógrafo', 'Clínica dentária moderna', 'Loja de roupa online'].map((idea) => (
              <Button key={idea} variant="boss-outline" size="sm" onClick={() => setPrompt(`Site para ${idea.toLowerCase()}`)}>{idea}</Button>
            ))}
          </div>
          <div><Button variant="boss" size="lg" onClick={generate} disabled={busy || !prompt.trim()} className="h-11 px-5">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Criar site</Button></div>
          {error && <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">{error}</p>}
          {projects.length > 0 && <div className="mt-2"><h3 className="mb-3 text-sm font-medium text-boss-text">Os meus projetos</h3>{projectList(false)}</div>}
          <div className="relative overflow-hidden rounded-lg border border-boss-line"><img src={workspaceImage} width={1536} height={1024} alt="Espaço de criação de sites" loading="lazy" className="h-64 w-full object-cover md:h-80" /><span className="absolute bottom-5 left-5 inline-flex items-center gap-2 rounded-md bg-boss-surface px-3 py-2 text-sm text-boss-text"><Globe className="size-4 text-boss-action" /> BOSS Studio</span></div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col border-b border-boss-line bg-boss-surface lg:h-full lg:w-80 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-boss-line p-4">
          <div><p className="text-xs font-medium text-boss-action">PROJETO</p><h3 className="font-semibold text-boss-text">Continuar o projeto</h3></div>
          <Button variant="ghost" size="icon" onClick={reset} title="Novo site" aria-label="Novo site"><RotateCcw /></Button>
        </div>
        <div className="hidden min-h-0 flex-1 space-y-2 overflow-y-auto p-4 lg:block">
          <p className="text-xs font-medium text-boss-muted">HISTÓRICO</p>
          {history.map((h, i) => (
            <div key={i} className="rounded-lg bg-boss-raised px-3 py-2 text-sm text-boss-text"><span className="mr-2 text-xs text-boss-muted">{i + 1}.</span>{h}</div>
          ))}
          {projects.length > 0 && <><p className="pt-3 text-xs font-medium text-boss-muted">OS MEUS PROJETOS</p>{projectList(true)}</>}
        </div>
        <div className="space-y-2 border-t border-boss-line p-4">
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} className="jarvis-input w-full resize-none text-sm"
            placeholder="Dá mais indicações (ex.: adiciona uma secção de contactos)..."
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); generate(); } }} />
          <Button variant="boss" onClick={generate} disabled={busy || !prompt.trim()} className="w-full">
            {busy ? <Loader2 className="animate-spin" /> : <Send />} Aplicar alteração
          </Button>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
        <div className="space-y-2 border-t border-boss-line p-4">
          <Button variant="boss" onClick={publish} disabled={publishing || busy} className="w-full">
            {publishing ? <Loader2 className="animate-spin" /> : <Rocket />} {siteId ? 'Atualizar site publicado' : 'Publicar site'}
          </Button>
          {siteId && (
            <div className="flex items-center gap-2 rounded-lg border border-boss-line bg-boss-raised p-2">
              <a href={publicUrl} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-xs text-boss-action underline">{publicUrl}</a>
              <Button variant="ghost" size="icon" onClick={copy} title="Copiar link" aria-label="Copiar link"><Copy /></Button>
            </div>
          )}
          {copied && <p className="text-xs text-boss-muted">Link copiado.</p>}
          <Button variant="boss-outline" onClick={download} className="w-full"><Download /> Descarregar</Button>
        </div>
      </aside>
      <div className="relative min-h-[60vh] flex-1 p-3">
        {busy && <div className="absolute inset-3 z-10 flex items-center justify-center rounded-lg bg-boss-overlay"><Loader2 className="size-8 animate-spin text-boss-action" /></div>}
        <iframe title="Pré-visualização do site" srcDoc={html} sandbox="allow-scripts" className="h-full min-h-[60vh] w-full rounded-lg border border-boss-line bg-boss-preview" />
      </div>
    </div>
  );
}
