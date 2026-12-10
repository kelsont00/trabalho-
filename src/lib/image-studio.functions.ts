import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { allowedImageCount, buildImagePrompt, sizeForRatio, PLAN_IMAGE_LIMITS } from "@/lib/image-studio";

const BUCKET = "boss-images";
type Ctx = { supabase: any; userId: string };

async function currentPlan(context: Ctx) {
  try {
    const { resolveBilling } = await import("@/lib/billing.functions");
    return (await resolveBilling(context)).plan as string;
  } catch {
    const { data } = await context.supabase.from("user_plans").select("plan").eq("user_id", context.userId).maybeSingle();
    return data?.plan || "starter";
  }
}

async function usedToday(context: Ctx) {
  const since = new Date(); since.setUTCHours(0, 0, 0, 0);
  const { count } = await context.supabase.from("images").select("id", { count: "exact", head: true }).eq("user_id", context.userId).gte("created_at", since.toISOString());
  return count || 0;
}

async function withUrls(context: Ctx, rows: any[]) {
  const paths = rows.map((r) => r.storage_path).filter(Boolean);
  const signed = paths.length ? (await context.supabase.storage.from(BUCKET).createSignedUrls(paths, 3600)).data || [] : [];
  const map = new Map(signed.map((s: any) => [s.path, s.signedUrl]));
  const sourcePaths = rows.map((r) => r.source_path).filter(Boolean);
  const src = sourcePaths.length ? (await context.supabase.storage.from(BUCKET).createSignedUrls(sourcePaths, 3600)).data || [] : [];
  const srcMap = new Map(src.map((s: any) => [s.path, s.signedUrl]));
  return rows.map((r) => ({
    id: r.id as string, prompt: r.prompt as string, finalPrompt: (r.final_prompt || r.prompt) as string,
    style: r.style as string | null, aspectRatio: (r.aspect_ratio || "1:1") as string, favorite: !!r.favorite,
    createdAt: r.created_at as string, url: (r.storage_path ? map.get(r.storage_path) : r.url) as string,
    sourceUrl: (r.source_path ? srcMap.get(r.source_path) : null) as string | null, sourcePath: r.source_path as string | null,
  }));
}

const ownPath = (userId: string) => z.string().max(300).refine((p) => p.startsWith(`${userId}/`) && !p.includes(".."));

export const listStudioImages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("images").select("*").order("created_at", { ascending: false }).limit(120);
    if (error) return { images: [], error: "Não foi possível carregar as tuas imagens." };
    const plan = await currentPlan(context);
    const used = await usedToday(context);
    const limits = PLAN_IMAGE_LIMITS[(plan in PLAN_IMAGE_LIMITS ? plan : "starter") as keyof typeof PLAN_IMAGE_LIMITS];
    return { images: await withUrls(context, data || []), plan, usedToday: used, limits };
  });

const genSchema = z.object({
  prompt: z.string().trim().min(2).max(2000),
  style: z.string().max(40).optional(),
  aspectRatio: z.string().max(5).default("1:1"),
  count: z.number().int().min(1).max(4).default(1),
  sourcePath: z.string().max(300).optional(),
});

export const generateStudioImages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => genSchema.parse(d))
  .handler(async ({ data, context }) => {
    if (data.sourcePath && !ownPath(context.userId).safeParse(data.sourcePath).success) return { images: [], error: "Imagem de referência inválida." };
    const plan = await currentPlan(context);
    const count = allowedImageCount(plan, data.count, await usedToday(context));
    if (count === 0) return { images: [], error: "Chegaste ao limite diário de imagens do teu plano. Passa a Pro para criar mais." };
    let source: Blob | undefined;
    if (data.sourcePath) {
      const { data: file, error } = await context.supabase.storage.from(BUCKET).download(data.sourcePath);
      if (error || !file) return { images: [], error: "Não foi possível abrir a imagem de referência." };
      source = file;
    }
    const { renderStudioImage } = await import("@/lib/boss-images.server");
    const finalPrompt = buildImagePrompt(data.prompt, data.style, data.aspectRatio);
    const results = await Promise.all(Array.from({ length: count }, () => renderStudioImage(finalPrompt, sizeForRatio(data.aspectRatio), source)));
    const rows: any[] = [];
    let firstError = "";
    for (const r of results) {
      if (!r.b64) { firstError ||= r.error || "Falhou uma imagem."; continue; }
      const path = `${context.userId}/${crypto.randomUUID()}.png`;
      const bytes = Uint8Array.from(atob(r.b64), (c) => c.charCodeAt(0));
      const up = await context.supabase.storage.from(BUCKET).upload(path, bytes, { contentType: "image/png" });
      if (up.error) { firstError ||= "A imagem foi criada mas não foi possível guardá-la."; continue; }
      const { data: row, error } = await context.supabase.from("images").insert({
        prompt: data.prompt, final_prompt: finalPrompt, url: "", storage_path: path, style: data.style || null,
        aspect_ratio: data.aspectRatio, source_path: data.sourcePath || null,
      }).select().single();
      if (error) { firstError ||= "A imagem foi criada mas não foi possível guardá-la."; continue; }
      rows.push(row);
    }
    return { images: await withUrls(context, rows), error: rows.length ? (firstError ? `Algumas versões falharam: ${firstError}` : "") : firstError };
  });

export const updateStudioImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), favorite: z.boolean().optional(), remove: z.boolean().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    if (data.remove) {
      const { data: row } = await context.supabase.from("images").select("storage_path").eq("id", data.id).maybeSingle();
      const { error } = await context.supabase.from("images").delete().eq("id", data.id);
      if (error) return { ok: false };
      if (row?.storage_path) await context.supabase.storage.from(BUCKET).remove([row.storage_path]);
      return { ok: true };
    }
    const { error } = await context.supabase.from("images").update({ favorite: !!data.favorite }).eq("id", data.id);
    return { ok: !error };
  });

export const improveImagePrompt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ prompt: z.string().trim().min(2).max(1000) }).parse(d))
  .handler(async ({ data }) => {
    const key = process.env["OPENROUTER_API_KEY"];
    if (!key) return { error: "O serviço de texto ainda não está configurado." };
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "nvidia/nemotron-3.5-super-vl:free", messages: [
          { role: "system", content: "Rewrite the user's image idea as one rich, vivid image-generation prompt (subject, setting, lighting, composition, details). Keep the user's language. Reply with the prompt only, max 80 words." },
          { role: "user", content: data.prompt },
        ] }),
      });
      if (!res.ok) return { error: "Não foi possível melhorar o prompt agora." };
      const json: any = await res.json();
      const text = String(json?.choices?.[0]?.message?.content || "").trim().replace(/^"|"$/g, "");
      return text ? { prompt: text.slice(0, 2000) } : { error: "Não foi possível melhorar o prompt agora." };
    } catch { return { error: "Não foi possível melhorar o prompt agora." }; }
  });
