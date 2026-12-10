// @ts-nocheck -- ported from the original app; database rows are loosely typed there
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Profile } from './types';
import type { Session } from '@supabase/supabase-js';

interface AuthContextType {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (email: string, password: string, name: string) => Promise<{ error: string | null; needsConfirmation?: boolean }>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sessionLoading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const loading = sessionLoading || (!!session && !profile && profileLoading) || (!!session && !profile);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
      if (!sess) {
        setProfile(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setProfile(null);
      return;
    }
    let active = true;
    setProfileLoading(true);
    (async () => {
      const user = session.user;
      let { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
      if (!data) {
        const name = user.user_metadata?.name || user.email?.split('@')[0] || 'BOSS';
        const created = await supabase.from('profiles').insert({ id: user.id, name }).select().maybeSingle();
        data = created.data;
      }
      if (active) {
        setProfile(data ?? { id: user.id, name: user.user_metadata?.name || user.email?.split('@')[0] || 'BOSS' });
        setProfileLoading(false);
      }
    })();
    return () => { active = false; };
  }, [session?.user?.id]);

  const signUp = async (email: string, password: string, name: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name }, emailRedirectTo: window.location.origin },
    });
    if (error) return { error: error.message };
    if (!data.session) {
      return { error: null, needsConfirmation: true };
    }
    return { error: null };
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error: error ? error.message : null };
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };

    if (data.user) {
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();

      if (existingProfile) {
        setProfile(existingProfile);
      } else {
        const fallbackName = email.toLowerCase() === 'kelsonteixeira93@gmail.com'
          ? 'Kelson Teixeira'
          : email.split('@')[0];
        const { data: createdProfile } = await supabase
          .from('profiles')
          .insert({ id: data.user.id, name: fallbackName })
          .select()
          .maybeSingle();
        if (createdProfile) setProfile(createdProfile);
      }
    }

    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ session, profile, loading, signUp, signIn, signOut, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
