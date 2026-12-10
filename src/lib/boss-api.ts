import { bossChat, bossImage, bossSearch, bossSite, bossSlides } from "@/lib/boss.functions";

const fns = {
  "boss-chat": bossChat,
  "boss-image": bossImage,
  "boss-search": bossSearch,
  "boss-slides": bossSlides,
  "boss-site": bossSite,
} as const;

/** Fetch-like wrapper so the screens keep their original response handling. */
export async function bossFetch(name: keyof typeof fns, init: { body?: string; [k: string]: unknown }) {
  const payload = init.body ? JSON.parse(init.body) : {};
  try {
    const data: any = await (fns[name] as any)({ data: payload });
    const ok = !(data && typeof data === "object" && "error" in data && data.error);
    return { ok, json: async () => data };
  } catch {
    return { ok: false, json: async () => ({ error: "Não foi possível concluir o pedido. Tenta novamente." }) };
  }
}
