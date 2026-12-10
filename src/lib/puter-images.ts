type PuterImages = {
  auth: { isSignedIn: () => boolean; signIn: () => Promise<unknown> };
  ai: { txt2img: (prompt: string, options: { model: string; input_images?: (string | Blob)[] }) => Promise<{ src: string }> };
};

declare global { interface Window { puter?: PuterImages } }

let loading: Promise<PuterImages> | undefined;

export function loadPuter(): Promise<PuterImages> {
  if (window.puter) return Promise.resolve(window.puter);
  if (loading) return loading;
  loading = new Promise<PuterImages>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://js.puter.com/v2/';
    script.async = true;
    script.onload = () => window.puter ? resolve(window.puter) : reject(new Error('Não foi possível iniciar o Puter.'));
    script.onerror = () => { script.remove(); reject(new Error('Não foi possível carregar o Puter. Verifica a ligação à Internet.')); };
    document.head.appendChild(script);
  }).catch((error: unknown) => { loading = undefined; throw error; });
  return loading;
}

export function puterError(error: unknown): string {
  const detail = error && typeof error === 'object' ? error as { code?: string; message?: string; msg?: string; error?: { code?: string; message?: string } } : {};
  const code = detail.error?.code ?? detail.code;
  const message = detail.error?.message || detail.message || detail.msg || '';
  if (code === 'insufficient_funds') return 'O saldo da tua conta Puter é insuficiente. Adiciona saldo no Puter para criar imagens.';
  if (code === 'auth_window_closed' || /authentication window was closed/i.test(message)) return 'A entrada no Puter foi cancelada. Não foi criada nenhuma imagem.';
  if (code === 'popup_blocked') return 'Permite a janela de entrada do Puter no teu navegador e tenta novamente.';
  if (/failed to extract image URL from Gemini response/i.test(message)) return 'O Puter não devolveu nenhuma imagem para este pedido. Não foi guardada nenhuma imagem.';
  return message || 'Não foi possível criar a imagem no Puter.';
}

export async function generatePuterImage(prompt: string, photo?: File | string): Promise<string> {
  const puter = window.puter;
  if (!puter) throw new Error('O Puter ainda está a carregar. Tenta novamente dentro de instantes.');
  // Called directly from the Generate click, before awaiting anything, so the popup is allowed.
  if (!puter.auth.isSignedIn()) await puter.auth.signIn();
  const image = await puter.ai.txt2img(prompt, { model: 'gemini-3-pro-image', ...(photo ? { input_images: [photo] } : {}) });
  if (image.src.startsWith('data:image/')) return image.src;
  if (!image.src.startsWith('https://')) throw new Error('O Puter não devolveu uma imagem válida.');
  const response = await fetch(image.src);
  if (!response.ok) throw new Error('A imagem foi criada, mas não foi possível transferi-la do Puter.');
  const blob = await response.blob();
  if (!blob.type.startsWith('image/')) throw new Error('O Puter não devolveu uma imagem válida.');
  // Persist the bytes, not a temporary provider URL, in the existing owner-only image history.
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Não foi possível guardar a imagem.'));
    reader.onerror = () => reject(new Error('Não foi possível guardar a imagem.'));
    reader.readAsDataURL(blob);
  });
}