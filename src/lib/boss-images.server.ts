import { editImage, generateImage, GatewayError } from "@lovable.dev/ai-gateway";

const MODEL = "openai/gpt-image-2.5-sunburst" as const;

/** Creates or edits an image through the Lovable AI Gateway and returns a data URL. */
export async function createBossImage(prompt: string, photo?: Blob): Promise<{ url?: string; error?: string }> {
  try {
    const res = photo
      ? await editImage({ model: MODEL, prompt, image: photo })
      : await generateImage({ model: MODEL, prompt, size: "1024x1024" });
    const b64 = res.data?.[0]?.b64_json;
    if (b64) return { url: `data:image/png;base64,${b64}` };
    return { error: "O serviço de imagens não devolveu nenhuma imagem para este pedido." };
  } catch (e) {
    console.error("BOSS image failed", e instanceof GatewayError ? { code: e.code, status: e.httpStatus, ids: e.ids } : e);
    if (e instanceof GatewayError) {
      if (e.httpStatus === 429) return { error: "Demasiados pedidos de imagens. Tenta novamente dentro de instantes." };
      if (e.httpStatus === 402) return { error: "Os créditos de IA esgotaram. Adiciona créditos para continuar." };
      if (e.httpStatus === 400) return { error: "Este pedido de imagem não foi aceite. Experimenta descrevê-lo de outra forma." };
    }
    return { error: "O serviço de imagens está indisponível agora. Tenta novamente dentro de instantes." };
  }
}

export type StudioSize = "1024x1024" | "1536x1024" | "1024x1536";
/** Studio variant: returns raw PNG base64 so the caller can store it. */
export async function renderStudioImage(prompt: string, size: StudioSize, source?: Blob): Promise<{ b64?: string; error?: string }> {
  try {
    const res = source
      ? await editImage({ model: MODEL, prompt, image: source, size })
      : await generateImage({ model: MODEL, prompt, size });
    const b64 = res.data?.[0]?.b64_json;
    return b64 ? { b64 } : { error: "O serviço de imagens não devolveu nenhuma imagem." };
  } catch (e) {
    console.error("BOSS studio image failed", e instanceof GatewayError ? { code: e.code, status: e.httpStatus, ids: e.ids } : e);
    if (e instanceof GatewayError) {
      if (e.httpStatus === 429) return { error: "Demasiados pedidos de imagens. Tenta novamente dentro de instantes." };
      if (e.httpStatus === 402) return { error: "Os créditos de IA esgotaram. Adiciona créditos para continuar." };
      if (e.httpStatus === 400) return { error: "Este pedido não foi aceite. Experimenta descrevê-lo de outra forma." };
    }
    return { error: "O serviço de imagens está indisponível agora. Tenta novamente dentro de instantes." };
  }
}
