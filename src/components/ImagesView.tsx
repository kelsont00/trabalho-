import { generatePuterImage, loadPuter, puterError } from '@/lib/puter-images';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import PhotoAttachment from '@/components/PhotoAttachment';
import { supabase } from '@/integrations/supabase/client';
import type { UserImage } from '@/lib/types';
import JarvisCore from '@/components/JarvisCore';
import { Loader2, Sparkles, Trash2, Download, Plus, ImageIcon } from 'lucide-react';

export default function ImagesView() {
  const [puterReady, setPuterReady] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [images, setImages] = useState<UserImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  useEffect(() => {
    if (!photo) { setPreview(''); return; }
    const url = URL.createObjectURL(photo); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  useEffect(() => {
    loadImages();
    loadPuter().then(() => setPuterReady(true)).catch((error: unknown) => setError(puterError(error)));
  }, []);

  const loadImages = async () => {
    const { data } = await supabase
      .from('images')
      .select('*')
      .order('created_at', { ascending: false });
    setImages((data || []) as UserImage[]);
    setLoading(false);
  };

  const handleGenerate = async () => {
    if (!prompt.trim() || generating || !puterReady) return;
    const requestedPrompt = prompt.trim();
    setGenerating(true);
    setError(null);

    try {
      const imageUrl = await generatePuterImage(requestedPrompt, photo ?? undefined);

      const { data: saved, error: saveError } = await supabase
        .from('images')
        .insert({ prompt: requestedPrompt, url: imageUrl })
        .select()
        .single();

      if (saveError) throw new Error('A imagem foi criada, mas não foi possível guardá-la.');
      if (saved) {
        setImages((prev) => [saved as UserImage, ...prev]);
        setPrompt('');
        setPhoto(null);
      }
    } catch (err) {
      setError(puterError(err));
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id: string) => {
    await supabase.from('images').delete().eq('id', id);
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleGenerate();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <JarvisCore size={56} />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 md:px-8 py-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-cyan-300 mb-2 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-cyan-400" />
            Criar ou editar imagem
          </h2>
          <p className="text-slate-500 font-mono text-sm">Descreve o que queres e a BOSS cria a imagem.</p>
        </div>

        <div className="jarvis-panel p-6 mb-8">
          <label className="block text-xs font-medium text-cyan-700 mb-2 font-mono uppercase tracking-wider">Descrição</label>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ex: Um gato astronauta flutuando no espaço, estilo cinematográfico"
            className="jarvis-input w-full mb-4"
          />

          <div className="mb-4"><PhotoAttachment file={photo} preview={preview} onChange={setPhoto} onError={setError} disabled={generating} /></div>
          <Button
            variant="boss"
            onClick={handleGenerate}
            disabled={generating || !prompt.trim() || !puterReady}
            className="w-full h-11 font-semibold"
          >
            {generating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> A gerar imagem...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" /> {puterReady ? (photo ? 'Editar fotografia' : 'Gerar imagem') : 'A ligar ao Puter...'}
              </>
            )}
          </Button>

          {error && (
            <p role="alert" className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-4 py-2.5 mt-4">{error}</p>
          )}
        </div>

        {images.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-cyan-700 mb-4 font-mono uppercase tracking-wider">Imagens criadas</h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {images.map((img) => (
                <div key={img.id} className="group jarvis-panel overflow-hidden hover:border-cyan-500/40 transition-all">
                  <div className="relative aspect-square bg-[#050a14]">
                    <img src={img.url} alt={img.prompt} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050a14] via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-end p-3 gap-2">
                      <a
                        href={img.url}
                        download
                        target="_blank"
                        rel="noreferrer"
                        className="bg-[#0a1424]/80 border border-cyan-500/30 text-cyan-300 rounded-lg p-2 hover:bg-cyan-500/20 transition-all"
                        title="Descarregar"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => handleDelete(img.id)}
                        className="bg-[#0a1424]/80 border border-red-500/30 text-red-400 rounded-lg p-2 hover:bg-red-500/20 transition-all"
                        title="Apagar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="p-3">
                    <p className="text-sm text-slate-300 line-clamp-2">{img.prompt}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {images.length === 0 && (
          <div className="text-center py-12">
            <ImageIcon className="w-12 h-12 text-cyan-900 mx-auto mb-3" />
            <p className="text-slate-600 font-mono text-sm">Ainda não tens imagens. Cria a primeira acima.</p>
          </div>
        )}
      </div>
    </div>
  );
}
