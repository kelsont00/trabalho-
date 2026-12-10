import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Mail, ShieldCheck } from 'lucide-react';

type Plan = 'starter' | 'pro' | 'enterprise';
interface Row { user_id: string; email: string; plan: Plan; created_at: string }

const labels: Record<Plan, string> = { starter: 'Starter', pro: 'Pro', enterprise: 'Enterprise' };

export default function AdminView({ onPlanChanged }: { onPlanChanged?: () => Promise<void> }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('user_plans').select('user_id,email,plan,created_at').order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError('Não foi possível carregar os utilizadores.');
        setRows((data ?? []) as Row[]);
        setLoading(false);
      });
  }, []);

  const changePlan = async (userId: string, plan: Plan) => {
    setSaving(userId);
    setError(null);
    const { data, error } = await supabase.from('user_plans').update({ plan, updated_at: new Date().toISOString() }).eq('user_id', userId).select('plan').single();
    if (error || !data) setError('Não foi possível mudar o plano.');
    else {
      setRows((prev) => prev.map((r) => (r.user_id === userId ? { ...r, plan: data.plan } : r)));
      await onPlanChanged?.();
    }
    setSaving(null);
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-8 md:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-cyan-300" />
          <h1 className="text-2xl font-bold text-white">Administração</h1>
          <span className="ml-auto font-mono text-xs text-slate-500">{rows.length} utilizadores</span>
        </div>
        {error && <p className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">{error}</p>}
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-cyan-400" /></div>
        ) : rows.length === 0 ? (
          <p className="jarvis-panel p-8 text-center text-sm text-slate-400">Ainda não há utilizadores registados.</p>
        ) : (
          <div className="jarvis-panel divide-y divide-cyan-500/10">
            {rows.map((r) => (
              <div key={r.user_id} className="flex flex-wrap items-center gap-3 p-4">
                <Mail className="h-4 w-4 flex-shrink-0 text-cyan-600" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-slate-200">{r.email}</p>
                  <p className="font-mono text-[11px] text-slate-500">{new Date(r.created_at).toLocaleString('pt-PT')}</p>
                </div>
                <select
                  value={r.plan}
                  disabled={saving === r.user_id}
                  onChange={(e) => changePlan(r.user_id, e.target.value as Plan)}
                  className="jarvis-input py-2 text-sm"
                  aria-label={`Plano de ${r.email}`}
                >
                  {(Object.keys(labels) as Plan[]).map((p) => <option key={p} value={p}>{labels[p]}</option>)}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
