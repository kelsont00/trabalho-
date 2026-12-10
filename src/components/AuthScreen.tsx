import bossLogo from '@/assets/boss_logo.png.asset.json';
import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import JarvisCore from '@/components/JarvisCore';
import { Lock, Mail, User, Loader2 } from 'lucide-react';
import SocialSignIn from '@/components/SocialSignIn';

interface AuthScreenProps {
  initialMode?: 'login' | 'signup';
  initialName?: string;
  initialEmail?: string;
  onClose?: () => void;
}

export default function AuthScreen({ initialMode = 'signup', initialName = '', initialEmail = '' }: AuthScreenProps) {
  const { signUp, signIn, resetPassword } = useAuth();
  const [notice, setNotice] = useState<string | null>(null);
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (mode === 'signup') {
      if (!name.trim()) {
        setError('Indica o teu nome.');
        setLoading(false);
        return;
      }
      const { error, needsConfirmation } = await signUp(email, password, name.trim());
      if (!error && needsConfirmation) {
        setNotice('Conta criada! Verifica o teu e-mail para confirmar e depois entra.');
        setMode('login');
      }
      if (error) {
        if (error.includes('already')) {
          setError('Este e-mail já está registado. Usa o separador Entrar.');
        } else if (error.includes('weak_password') || error.includes('known to be weak')) {
          setError('Escolhe uma palavra-passe mais forte, com pelo menos 8 caracteres.');
        } else {
          setError(error);
        }
      }
    } else {
      const { error } = await signIn(email, password);
      if (error) {
        setError('E-mail ou palavra-passe incorretos.');
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-boss-canvas px-4 py-12 relative overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-30" />
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <JarvisCore size={72} />
          </div>
          <h1><img src={bossLogo.url} alt="BOSS" className="mx-auto h-10 w-auto" /></h1>
          <p className="text-slate-500 mt-2 font-mono text-sm">SISTEMA INICIADO · PRONTO</p>
        </div>

        <div className="jarvis-panel jarvis-glow p-8">
          <div className="flex gap-2 mb-6 p-1 bg-[#050a14]/60 rounded-lg border border-cyan-500/10">
            <button
              onClick={() => { setMode('signup'); setError(null); }}
              className={`flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-all ${
                mode === 'signup'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30'
                  : 'text-slate-500 hover:text-cyan-300'
              }`}
            >
              Criar conta
            </button>
            <button
              onClick={() => { setMode('login'); setError(null); }}
              className={`flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-all ${
                mode === 'login'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30'
                  : 'text-slate-500 hover:text-cyan-300'
              }`}
            >
              Entrar
            </button>
          </div>

          <SocialSignIn />
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-cyan-700 mb-1.5 font-mono uppercase tracking-wider">Nome</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-cyan-700" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="O teu nome"
                    className="jarvis-input pl-10 w-full"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-cyan-700 mb-1.5 font-mono uppercase tracking-wider">E-mail</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-cyan-700" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="o.teu@email.com"
                  required
                  className="jarvis-input pl-10 w-full"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-cyan-700 mb-1.5 font-mono uppercase tracking-wider">Palavra-passe</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-cyan-700" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="jarvis-input pl-10 w-full"
                />
              </div>
            </div>

            {mode === 'login' && (
              <button
                type="button"
                onClick={async () => {
                  setError(null);
                  if (!email) { setError('Indica o teu e-mail primeiro.'); return; }
                  const { error } = await resetPassword(email);
                  if (error) setError(error);
                  else setNotice('Enviámos um link para o teu e-mail para definires uma nova palavra-passe.');
                }}
                className="text-xs text-cyan-500 hover:text-cyan-300 font-mono"
              >
                Primeira vez aqui após a mudança ou esqueceste a palavra-passe? Definir palavra-passe
              </button>
            )}

            {notice && (
              <p className="text-sm text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 rounded-lg px-4 py-2.5">{notice}</p>
            )}

            {error && (
              <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2.5">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold py-3 rounded-xl hover:from-cyan-400 hover:to-blue-500 transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              {mode === 'signup' ? 'Iniciar sistema' : 'Entrar'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
