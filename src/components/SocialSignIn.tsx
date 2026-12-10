import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { lovable } from '@/integrations/lovable';
import appleLogo from '@/assets/apple-sign-in.svg';

export default function SocialSignIn() {
  const [pending, setPending] = useState<'google' | 'apple' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const signIn = async (provider: 'google' | 'apple') => {
    setPending(provider);
    setError(null);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) setError('Não foi possível entrar. Tenta novamente.');
    } catch {
      setError('Não foi possível entrar. Tenta novamente.');
    } finally {
      setPending(null);
    }
  };
  return <div className="mb-5 space-y-3" aria-busy={pending !== null}>
    <Button variant="google" className="h-11 w-full gap-2.5 px-3 [&_svg]:size-[18px]" disabled={pending !== null} onClick={() => signIn('google')}>
      <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
      Continuar com Google
    </Button>
    <Button variant="apple" className="h-11 w-full gap-2 px-4 py-0 font-sans text-[19px]" disabled={pending !== null} onClick={() => signIn('apple')}><img src={appleLogo} alt="" className="h-11 w-[31px] shrink-0" />Continuar com Apple</Button>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex items-center gap-3 pt-2 text-xs text-boss-muted"><span className="h-px flex-1 bg-boss-line" />ou com e-mail<span className="h-px flex-1 bg-boss-line" /></div>
  </div>;
}