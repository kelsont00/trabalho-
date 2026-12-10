import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

export const Route = createFileRoute("/s/$id")({
  head: () => ({ meta: [{ title: "Site publicado — BOSS Studio" }, { name: "description", content: "Um site criado e publicado com a BOSS Studio." }, { property: "og:title", content: "Site publicado — BOSS Studio" }, { property: "og:description", content: "Um site criado e publicado com a BOSS Studio." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  server: {
    handlers: {
      GET: async ({ params }) => {
        const url = process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
        if (!url || !key || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.id)) return new Response("Site não encontrado", { status: 404 });
        const sb = createClient(url, key, { auth: { persistSession: false }, global: { fetch: (input, init) => { const headers = new Headers(init?.headers); if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization"); headers.set("apikey", key); return fetch(input, { ...init, headers }); } } });
        const { data, error } = await sb.rpc("read_published_site_html", { site_id: params.id });
        if (error || typeof data !== "string") return new Response("Site não encontrado", { status: 404 });
        return new Response(data, {
          headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "sandbox allow-scripts allow-forms allow-popups" },
        });
      },
    },
  },
});
