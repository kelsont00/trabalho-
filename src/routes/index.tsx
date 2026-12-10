import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import BossApp from "@/components/BossApp";
import JarvisCore from "@/components/JarvisCore";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BOSS — Assistente IA" },
      { name: "description", content: "BOSS PT — a tua assistente de IA pessoal. Pergunta, pesquisa, cria slides, gera imagens." },
      { property: "og:title", content: "BOSS — Assistente IA" },
      { property: "og:description", content: "Pergunta, pesquisa, cria slides e gera imagens com a BOSS." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <ClientOnly fallback={<div className="min-h-screen bg-[#050a14] flex items-center justify-center"><JarvisCore size={64} /></div>}>
      <BossApp />
    </ClientOnly>
  );
}
