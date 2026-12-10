import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Lock, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import JarvisCore from "@/components/JarvisCore";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Definir palavra-passe — BOSS" },
      { name: "description", content: "Define uma nova palavra-passe para a tua conta BOSS." },
      { property: "og:title", content: "Definir palavra-passe — BOSS" },
      { property: "og:description", content: "Define uma nova palavra-passe para a tua conta BOSS." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) setError(error.message);
    else navigate({ to: "/" });
  };

  return (
    <div className="theme-dark boss-shell min-h-screen flex items-center justify-center bg-background px-4 relative">
      <div className="absolute inset-0 bg-grid opacity-30" />
      <div className="relative w-full max-w-md">
        <div className="flex justify-center mb-6"><JarvisCore size={64} /></div>
        <form onSubmit={submit} className="jarvis-panel jarvis-glow p-8 space-y-4">
          <h1 className="text-xl font-bold text-cyan-300">Nova palavra-passe</h1>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-cyan-700" />
            <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="jarvis-input pl-10 w-full" />
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50">
            {loading && <Loader2 className="w-5 h-5 animate-spin" />}Guardar e entrar
          </button>
        </form>
      </div>
    </div>
  );
}
