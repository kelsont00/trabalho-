// @ts-nocheck -- ported from the original app; database rows are loosely typed there
import { bossFetch } from '@/lib/boss-api';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import type { SlideDeck } from '@/lib/types';
import JarvisCore from '@/components/JarvisCore';
import { Loader2, Sparkles, ChevronLeft, ChevronRight, FileText, Trash2, Plus } from 'lucide-react';

interface SavedDeck {
  id: string;
  title: string;
  topic: string;
  content: SlideDeck;
  created_at: string;
}

export default function SlidesView() {
  const { profile } = useAuth();
  const [topic, setTopic] = useState('');
  const [slideCount, setSlideCount] = useState(6);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decks, setDecks] = useState<SavedDeck[]>([]);
  const [activeDeck, setActiveDeck] = useState<SavedDeck | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [loading, setLoading] = useState(true);
  const fallbackImage = 'https://images.pexels.com/photos/577210/pexels-photo-577210.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

  useEffect(() => {
    loadDecks();
  }, []);

  const loadDecks = async () => {
    const { data } = await supabase
      .from('slides')
      .select('*')
      .order('created_at', { ascending: false });
    setDecks(data || []);
    setLoading(false);
  };

  const handleGenerate = async () => {
    if (!topic.trim() || generating) return;
    setGenerating(true);
    setError(null);

    try {
      const headers = {
        Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
        'Content-Type': 'application/json',
      };

      const response = await bossFetch('boss-slides', {
        method: 'POST',
        headers,
        body: JSON.stringify({ topic: topic.trim(), name: profile?.name, slideCount }),
      });

      if (!response.ok) throw new Error('Falha ao gerar slides');
      const data = await response.json();

      if (data.error) throw new Error(data.error);

      const deck: SlideDeck = data;

      const { data: saved } = await supabase
        .from('slides')
        .insert({
          title: deck.title,
          topic: topic.trim(),
          content: deck,
        })
        .select()
        .single();

      if (saved) {
        const newDeck: SavedDeck = saved;
        setDecks((prev) => [newDeck, ...prev]);
        setActiveDeck(newDeck);
        setCurrentSlide(0);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar slides. Tenta novamente.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id: string) => {
    await supabase.from('slides').delete().eq('id', id);
    setDecks((prev) => prev.filter((d) => d.id !== id));
    if (activeDeck?.id === id) {
      setActiveDeck(null);
    }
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

  if (activeDeck) {
    const slides = activeDeck.content.slides || [];
    const slide = slides[currentSlide];

    return (
      <div className="h-full flex flex-col">
        <div className="px-4 md:px-8 py-4 border-b border-cyan-500/10 flex items-center justify-between">
          <button
            onClick={() => setActiveDeck(null)}
            className="text-slate-500 hover:text-cyan-400 transition-colors flex items-center gap-2 text-sm font-mono"
          >
            <ChevronLeft className="w-4 h-4" /> VOLTAR
          </button>
          <span className="text-cyan-700 text-sm font-mono">
            {currentSlide + 1} / {slides.length}
          </span>
        </div>

        <div className="flex-1 flex items-center justify-center px-4 md:px-8 py-6">
          <div className="w-full max-w-4xl">
            <div className={`jarvis-panel jarvis-glow overflow-hidden min-h-[400px] flex flex-col ${currentSlide % 2 ? 'md:flex-row-reverse' : 'md:flex-row'}`}>
              <img onError={(e) => { if (e.currentTarget.src !== fallbackImage) e.currentTarget.src = fallbackImage; }} src={slide?.imageUrl || fallbackImage} alt="Imagem ilustrativa do slide" className="w-full md:w-2/5 h-48 md:h-auto object-cover" />
              <div className="p-8 md:p-14 flex-1 flex flex-col justify-center">
                <h2 className="text-2xl md:text-4xl font-bold text-cyan-300 mb-6">
                  {slide?.title || ''}
                </h2>
                {slide?.content && (
                  <p className="text-slate-300 text-base md:text-lg leading-relaxed mb-6">
                    {slide.content}
                  </p>
                )}
                {slide?.bullets && slide.bullets.length > 0 && (
                  <ul className="space-y-3">
                    {slide.bullets.map((bullet, i) => (
                      <li key={i} className="flex items-start gap-3 text-slate-200">
                        <span className="w-2 h-2 rounded-full bg-cyan-400 mt-2 flex-shrink-0" style={{ boxShadow: '0 0 8px rgba(34,211,238,0.5)' }} />
                        <span className="text-base md:text-lg leading-relaxed">{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 mt-6">
              <button
                onClick={() => setCurrentSlide((s) => Math.max(0, s - 1))}
                disabled={currentSlide === 0}
                className="bg-[#0a1424] border border-cyan-500/20 hover:border-cyan-500/50 text-cyan-300 rounded-lg p-3 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => setCurrentSlide((s) => Math.min(slides.length - 1, s + 1))}
                disabled={currentSlide === slides.length - 1}
                className="bg-[#0a1424] border border-cyan-500/20 hover:border-cyan-500/50 text-cyan-300 rounded-lg p-3 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 md:px-8 py-6">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-cyan-300 mb-2 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-cyan-400" />
            Gerar apresentação
          </h2>
          <p className="text-slate-500 font-mono text-sm">Descreve o tema e a BOSS cria a apresentação completa.</p>
        </div>

        <div className="jarvis-panel p-6 mb-8">
          <label className="block text-xs font-medium text-cyan-700 mb-2 font-mono uppercase tracking-wider">Tema</label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ex: Energias renováveis em Portugal"
            className="jarvis-input w-full mb-4"
          />

          <div className="flex items-center gap-4 mb-4">
            <label className="text-sm font-medium text-cyan-700 font-mono">SLIDES:</label>
            <input
              type="range"
              min={3}
              max={12}
              value={slideCount}
              onChange={(e) => setSlideCount(Number(e.target.value))}
              className="flex-1 accent-cyan-400"
            />
            <span className="text-cyan-400 font-semibold w-8 text-center font-mono">{slideCount}</span>
          </div>

          <button
            onClick={handleGenerate}
            disabled={generating || !topic.trim()}
            className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold py-3 rounded-xl hover:from-cyan-400 hover:to-blue-500 transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {generating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> A gerar...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" /> Gerar apresentação
              </>
            )}
          </button>

          {error && (
            <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2.5 mt-4">{error}</p>
          )}
        </div>

        {decks.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-cyan-700 mb-4 font-mono uppercase tracking-wider">Apresentações guardadas</h3>
            <div className="space-y-3">
              {decks.map((deck) => (
                <div
                  key={deck.id}
                  className="group jarvis-panel hover:border-cyan-500/40 p-4 transition-all cursor-pointer flex items-center justify-between"
                  onClick={() => {
                    setActiveDeck(deck);
                    setCurrentSlide(0);
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-cyan-100 font-medium truncate">{deck.title}</p>
                      <p className="text-slate-600 text-sm truncate font-mono">
                        {deck.content.slides?.length || 0} slides · {deck.topic}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(deck.id);
                    }}
                    className="text-slate-700 hover:text-red-400 transition-colors p-2 opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {decks.length === 0 && (
          <div className="text-center py-12">
            <Plus className="w-12 h-12 text-cyan-900 mx-auto mb-3" />
            <p className="text-slate-600 font-mono text-sm">Ainda não tens apresentações. Cria a primeira acima.</p>
          </div>
        )}
      </div>
    </div>
  );
}
