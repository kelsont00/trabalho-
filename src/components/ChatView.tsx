// @ts-nocheck -- ported from the original app; database rows are loosely typed there
import { bossFetch } from '@/lib/boss-api';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import type { ChatMessage, SearchHistory, SearchResult, SearchImage } from '@/lib/types';
import { Button } from '@/components/ui/button';
import JarvisCore from '@/components/JarvisCore';
import { History, Search, Send, Loader2, Trash2, ExternalLink, X, ImageIcon } from 'lucide-react';
import PhotoAttachment from '@/components/PhotoAttachment';
import { Message, MessageContent, MessageResponse } from '@/components/ai-elements/message';
import { PromptInput, PromptInputTextarea, PromptInputFooter, PromptInputSubmit } from '@/components/ai-elements/prompt-input';
import { Code2, Lightbulb, ArrowUp, Mic, AudioLines, Square } from 'lucide-react';
import { useChatVoice } from '@/hooks/use-chat-voice';

export default function ChatView({ newChatSignal = 0 }: { newChatSignal?: number }) {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pastMessages, setPastMessages] = useState<ChatMessage[]>([]);
  const [history, setHistory] = useState<SearchHistory[]>([]);
  const [lastSearch, setLastSearch] = useState<SearchResult[]>([]);
  const [lastImages, setLastImages] = useState<SearchImage[]>([]);
  const [imageOnly, setImageOnly] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [photoMode, setPhotoMode] = useState<'edit' | 'ask'>('ask');
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!photo) { setPreview(''); return; }
    const url = URL.createObjectURL(photo); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  useEffect(() => {
    const paths = messages.flatMap((m) => m.attachments || []);
    if (!paths.length) return;
    let active = true;
    supabase.storage.from('chat-photos').createSignedUrls(paths, 3600).then(({ data }) => {
      if (active) setPhotoUrls(Object.fromEntries((data || []).filter((x) => x.signedUrl).map((x) => [x.path, x.signedUrl])));
    });
    return () => { active = false; };
  }, [messages]);

  useEffect(() => {
    Promise.all([loadMessages(), loadHistory()]).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  const loadMessages = async () => {
    const { data, error: loadError } = await supabase
      .from('chats')
      .select('*')
      .order('created_at', { ascending: true });
    if (loadError) setError('Não foi possível carregar as mensagens.');
    else setPastMessages(((data || []) as ChatMessage[]).filter((m) => m.role === 'user').reverse());
  };

  const loadHistory = async () => {
    const { data } = await supabase
      .from('search_history')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    setHistory((data || []) as SearchHistory[]);
  };

  const isImageRequest = (text: string): boolean => {
    const normalized = text.toLowerCase();
    const patterns = [
      /\b(cria|criar|gera|gerar|quero ver|mostra|me (mostra|dá|da)|ver)\b[^.]*\b(imagem|fotos?|fotografias?|ilustração|retrato|arte)\b/,
      /\b(imagem|fotos?|fotografias?)\b[^.]*\b(de|do|da|dos|das|d\?)\b/,
      /\b(mostra|ver|quero)\b[^.]*\b(de|do|da)\b/,
      /^\s*(imagem|fotos?|fotografias?)\s*[:;,]?\s*$/i,
    ];
    return patterns.some((pattern) => pattern.test(normalized));
  };

  const searchGoogle = async (query: string): Promise<{ results: SearchResult[]; images: SearchImage[] }> => {
    const session = (await supabase.auth.getSession()).data.session;
    const response = await bossFetch('boss-search', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session?.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query }),
    });
    if (!response.ok) return { results: [], images: [] };
    const data = await response.json();
    const results = Array.isArray(data.results) ? data.results as SearchResult[] : [];
    const images = Array.isArray(data.images) ? data.images as SearchImage[] : [];
    await supabase.from('search_history').insert({ query, results });
    setHistory((prev) => [
      { id: crypto.randomUUID(), query, results, created_at: new Date().toISOString() },
      ...prev,
    ].slice(0, 30));
    return { results, images };
  };

  const sendRef = useRef<((text: string, readAloud?: boolean) => Promise<void>) | null>(null);
  const sendingRef = useRef(false);
  const voice = useChatVoice({ onInput: setInput, onError: setError, onSend: (text) => sendRef.current?.(text, true) });
  const { listening, voiceOpen } = voice;
  const startVoice = (mode: 'dictate' | 'voice') => voice.start(mode, input);

  const handleSend = async (override?: unknown, readAloud = false) => {
    const attached = photo;
    const rawText = typeof override === 'string' ? override : input;
    const text = rawText.trim() || (attached ? 'Descreve esta fotografia.' : '');
    if (!text || sendingRef.current) return;
    sendingRef.current = true;
    const edit = attached && photoMode === 'edit';
    const wantsImage = !attached && isImageRequest(text);

    setInput('');
    setSending(true);
    setError(null);
    setLastSearch([]);
    setLastImages([]);
    setImageOnly(false);

    try {
    let attachments: string[] = [];
    if (attached) {
      const session = (await supabase.auth.getSession()).data.session;
      if (!session) throw new Error('Inicia sessão para enviar uma fotografia.');
      const path = `${session.user.id}/${crypto.randomUUID()}.${attached.type.split('/')[1]}`;
      const { error: uploadError } = await supabase.storage.from('chat-photos').upload(path, attached, { contentType: attached.type });
      if (uploadError) throw new Error('Não foi possível enviar a fotografia.');
      attachments = [path];
    }
    const { data: savedMsg, error: messageError } = await supabase
      .from('chats')
      .insert({ role: 'user', content: text, attachments })
      .select()
      .maybeSingle();
    if (savedMsg) setMessages((prev) => [...prev, savedMsg]);
    if (messageError) throw new Error('Não foi possível guardar a mensagem.');
    setPhoto(null);
      if (wantsImage || edit) {
        const imageRes = await bossFetch('boss-image', { method: 'POST', body: JSON.stringify({ prompt: text, ...(edit ? { photo: attachments[0] } : {}) }) });
        const imageData = await imageRes.json();
        if (!imageRes.ok || typeof imageData?.url !== 'string') throw new Error(typeof imageData?.error === 'string' ? imageData.error : 'Não foi possível criar a imagem.');
        const imageUrl: string = imageData.url;
        const { error: imageError } = await supabase.from('images').insert({ prompt: text, url: imageUrl });
        if (imageError) throw new Error('A imagem foi criada, mas não foi possível guardá-la.');
        setLastImages([{ url: imageUrl, alt: text }]);
        setImageOnly(true);
        const reply = edit ? `Editei a tua fotografia: "${text}".` : `Criei uma imagem com base no teu pedido: "${text}".`;
        const { data: savedReply } = await supabase
          .from('chats')
          .insert({ role: 'assistant', content: reply })
          .select()
          .maybeSingle();
        if (savedReply) setMessages((prev) => [...prev, savedReply]);
        return;
      }

      let searchData: { results: SearchResult[]; images: SearchImage[] } = { results: [], images: [] };
      try { if (!attached) {
        searchData = await searchGoogle(text);
      }
      } catch {
        setError('A pesquisa não ficou disponível, mas a BOSS vai tentar responder na mesma.');
      }
      setLastSearch(searchData.results);
      setLastImages(searchData.images);
      setImageOnly(false);

      const searchResults = searchData.results;
      const session = (await supabase.auth.getSession()).data.session;
      const conversationMessages = [
        ...messages.map((message) => ({ role: message.role, content: message.content, attachments: message.attachments || [] })),
        {
          role: 'user' as const,
          attachments,
          content: searchResults.length > 0
            ? `${text}\n\nResultados atuais encontrados no Google:\n${searchResults.map((result) => `- ${result.title}: ${result.snippet} (${result.url})`).join('\n')}`
            : text,
        },
      ];

      const response = await bossFetch('boss-chat', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session?.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messages: conversationMessages, name: profile?.name }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data?.error === 'string' ? data.error : 'Falha na resposta');
      const reply = typeof data.reply === 'string' ? data.reply : 'Não consegui responder agora.';

      const { data: savedReply, error: replyError } = await supabase
        .from('chats')
        .insert({ role: 'assistant', content: reply })
        .select()
        .maybeSingle();
      if (replyError || !savedReply) throw new Error('A resposta chegou, mas não foi possível guardá-la. Tenta novamente.');
      setMessages((prev) => [...prev, savedReply]);
      if (readAloud) voice.speak(reply);
    } catch (e) {
      const msg = e instanceof Error && e.message !== 'Falha na resposta' ? e.message : 'Ocorreu um erro ao pesquisar ou falar com a IA. Tenta novamente.';
      setError(msg);
      if (attached) setPhoto(attached);
      setInput(text);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };
  sendRef.current = handleSend;

  const handleClear = async () => {
    setPastMessages((prev) => [...messages.filter((m) => m.role === 'user').reverse(), ...prev]);
    setMessages([]);
  };

  const handleClearHistory = async () => {
    await supabase.from('search_history').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('chats').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    setHistory([]);
    setPastMessages([]);
    setShowHistory(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  useEffect(() => { if (newChatSignal > 0) void handleClear(); }, [newChatSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return <div className="flex items-center justify-center h-full"><JarvisCore size={56} /></div>;
  }

  return (
    <div className={`boss-conversation flex flex-col h-full relative ${messages.length === 0 ? 'is-empty' : ''}`}>
      <div className="border-b border-cyan-500/10 px-4 md:px-8 py-3 flex justify-end">
        <Button variant="ghost"
          onClick={() => setShowHistory((value) => !value)}
          className="text-slate-500 hover:text-cyan-400 transition-colors text-sm flex items-center gap-2 font-mono"
        >
          <History className="w-4 h-4" /> Histórico ({history.length + pastMessages.length})
        </Button>
      </div>

      {voiceOpen && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-background px-6 py-4 text-center" role="dialog" aria-label="Conversa por voz">
          <Button type="button" variant="ghost" size="icon" aria-label="Fechar voz" onClick={voice.close} className="absolute top-4 right-4"><X /></Button>
          <h2 className="text-4xl font-semibold text-foreground">Conheça a Voz</h2>
          <p className="mt-3 max-w-md text-muted-foreground">Diga o que lhe vai na mente. A BOSS ouve e responde em voz alta.</p>
          <div className="mt-8 flex flex-col items-center gap-5">
            <div className={`flex h-60 w-60 items-center justify-center ${listening === 'voice' || sending ? 'animate-pulse' : ''}`}><JarvisCore size={200} /></div>
            <Button type="button" variant="outline" onClick={() => startVoice('voice')} disabled={sending || listening === 'dictate'} className="rounded-full px-6 py-5 text-base">
              {sending ? <><Loader2 className="animate-spin" /> A pensar…</> : listening === 'voice' ? <><Square /> A ouvir… toque para parar</> : voice.speaking ? <><Mic /> Falar novamente</> : <><Mic /> Toque para falar</>}
            </Button>
          </div>
          <div className="mt-4 max-h-32 w-full max-w-xl overflow-y-auto space-y-3" aria-live="polite">
            {voice.transcript && <p className="text-sm text-muted-foreground">{voice.transcript}</p>}
            {voice.reply && <p className="text-sm text-foreground">{voice.reply}</p>}
          </div>
          {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
        </div>
      )}

      {showHistory && (
        <aside className="absolute z-20 top-14 right-4 md:right-8 w-[min(360px,calc(100%-32px))] max-h-[70vh] overflow-y-auto jarvis-panel jarvis-glow p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-cyan-300 font-mono text-sm uppercase tracking-wider">Histórico</h3>
            <div className="flex items-center gap-2">
              {(history.length > 0 || pastMessages.length > 0) && <Button variant="ghost" onClick={handleClearHistory} className="text-xs text-red-400 hover:text-red-300">Limpar</Button>}
              <Button variant="ghost" onClick={() => setShowHistory(false)} className="text-slate-500 hover:text-cyan-300"><X className="w-4 h-4" /></Button>
            </div>
          </div>
          {pastMessages.length > 0 && (
            <div className="space-y-2 mb-4">
              <p className="text-xs text-slate-500 font-mono uppercase">Perguntas anteriores</p>
              {pastMessages.slice(0, 50).map((m) => (
                <Button variant="ghost" key={m.id} onClick={() => { setInput(m.content); setShowHistory(false); }}
                  className="w-full justify-start text-left rounded-lg border border-cyan-500/10 p-3">
                  <span className="text-sm text-slate-300 truncate">{m.content}</span>
                </Button>
              ))}
            </div>
          )}
          {history.length === 0 && pastMessages.length === 0 ? (
            <p className="text-sm text-slate-600">Ainda não tens pesquisas guardadas.</p>
          ) : (
            <div className="space-y-2">
              {history.map((item) => (
                <Button variant="ghost"
                  key={item.id}
                  onClick={() => { setInput(item.query); setShowHistory(false); }}
                  className="w-full text-left rounded-lg bg-[#050a14]/60 hover:bg-cyan-500/10 border border-cyan-500/10 hover:border-cyan-500/30 p-3 transition-all"
                >
                  <p className="text-sm text-slate-300 truncate">{item.query}</p>
                  <p className="text-xs text-cyan-700 mt-1 font-mono">{item.results.length} resultados</p>
                </Button>
              ))}
            </div>
          )}
        </aside>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 md:px-8 py-6 space-y-4">
        <div className="max-w-3xl mx-auto w-full">
          {messages.length === 0 && (
            <div className="boss-chat-greeting">
              <div className="boss-orb" aria-hidden="true" />
              <h1>Olá, {profile?.name || 'boss'}, podes perguntar no BOSS</h1>
              <p>Escreve, programa, traduz, cria imagens ou explora qualquer ideia.</p>
            </div>
          )}

          {messages.map((message) => (
            <Message key={message.id} from={message.role} className="mb-5">
              <MessageContent className="boss-message-content">
                {(message.attachments || []).map((path) => photoUrls[path] && <img key={path} src={photoUrls[path]} alt="Fotografia enviada" className="mb-3 max-h-64 max-w-full rounded-md object-contain" />)}
                <MessageResponse>{message.content}</MessageResponse>
              </MessageContent>
            </Message>
          ))}

          {(lastSearch.length > 0 || lastImages.length > 0) && !sending && (
            <div className="jarvis-panel p-4 mb-4">
              <div className="flex items-center gap-2 text-cyan-400 text-sm font-medium mb-3 font-mono uppercase tracking-wider">
                {imageOnly ? <ImageIcon className="w-4 h-4" /> : <Search className="w-4 h-4" />}
                {imageOnly ? 'Imagem criada pela BOSS' : 'Pesquisa no Google'}
              </div>
              {lastImages.length > 0 && (
                <div className={`grid gap-2 mb-4 ${imageOnly ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-3 sm:grid-cols-4'}`}>
                  {lastImages.slice(0, imageOnly ? 9 : 8).map((image) => (
                    <a key={image.url} href={image.url} target="_blank" rel="noreferrer">
                      <img src={image.url} alt={image.alt} className={`w-full object-cover rounded-lg bg-slate-800 ${imageOnly ? 'h-40 sm:h-48' : 'h-20'}`} />
                    </a>
                  ))}
                </div>
              )}
              {!imageOnly && (
                <div className="grid gap-2">
                  {lastSearch.slice(0, 4).map((result) => (
                    <a key={result.url} href={result.url} target="_blank" rel="noreferrer" className="group flex items-start gap-2 text-sm">
                      <ExternalLink className="w-3.5 h-3.5 text-cyan-700 group-hover:text-cyan-400 mt-0.5 flex-shrink-0" />
                      <span className="text-slate-400 group-hover:text-cyan-300 truncate">{result.title}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {sending && (
            <div className="flex justify-start mb-4 items-center gap-3">
              <JarvisCore size={28} />
              <div className="bg-[#0a1424]/80 border border-cyan-500/20 rounded-2xl px-4 py-3 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400 typing-dot" style={{ animationDelay: '0s' }} />
                <span className="w-2 h-2 rounded-full bg-cyan-400 typing-dot" style={{ animationDelay: '0.2s' }} />
                <span className="w-2 h-2 rounded-full bg-cyan-400 typing-dot" style={{ animationDelay: '0.4s' }} />
              </div>
            </div>
          )}
          {error && <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2.5 mb-4 max-w-3xl mx-auto">{error}</p>}
        </div>
      </div>

      <div className="boss-reference-composer px-4 md:px-8 py-4">
        <PromptInput onSubmit={({ text }) => handleSend(text)} className="boss-prompt mx-auto max-w-3xl">
        <PromptInputTextarea value={input} onChange={(e) => setInput(e.target.value)} placeholder="Perguntar à BOSS" disabled={sending} />
        <PromptInputFooter>
          <PhotoAttachment file={photo} preview={preview} onChange={setPhoto} onError={setError} disabled={sending} />
          {photo && <div className="flex gap-1" role="group" aria-label="Pedido sobre a fotografia">
            <Button type="button" variant={photoMode === 'edit' ? 'boss' : 'boss-outline'} size="sm" aria-pressed={photoMode === 'edit'} onClick={() => setPhotoMode('edit')} disabled={sending}>Editar imagem</Button>
            <Button type="button" variant={photoMode === 'ask' ? 'boss' : 'boss-outline'} size="sm" aria-pressed={photoMode === 'ask'} onClick={() => setPhotoMode('ask')} disabled={sending}>Perguntar sobre a foto</Button>
          </div>}
          <div className="boss-voice-actions ml-auto flex items-center gap-1">
          <Button type="button" variant="ghost" size="icon" aria-label="Ditar mensagem" title="Ditar" onClick={() => startVoice('dictate')} disabled={sending || listening === 'voice'}>{listening === 'dictate' ? <Square className="text-red-400" /> : <Mic />}</Button>
          {input.trim() || photo || sending ? (
            <PromptInputSubmit variant="boss" aria-label="Enviar mensagem" title="Enviar mensagem" status={sending ? 'submitted' : 'ready'} disabled={sending || (!input.trim() && !photo)} className="boss-chat-send">{sending ? <Loader2 className="animate-spin" /> : <ArrowUp />}</PromptInputSubmit>
          ) : (
            <Button type="button" variant="boss" size="icon" aria-label="Falar com a BOSS" title="Modo de voz" onClick={voice.open} disabled={listening === 'dictate'} className="boss-chat-send"><AudioLines /></Button>
          )}
          </div>
        </PromptInputFooter>
        </PromptInput>
        {messages.length === 0 && <div className="boss-suggestions mx-auto max-w-3xl">
          {([
            [Code2, 'Explicar código', 'Encontra o erro neste código: ', '«Encontra o erro neste código JavaScript…»'],
            [ImageIcon, 'Criar imagem', 'Cria uma imagem de ', '«Cria uma imagem de um gato astronauta…»'],
            [Lightbulb, 'Ter ideias', 'Dá-me ideias para ', '«Dá-me ideias para um podcast sobre tecnologia…»'],
          ] as const).map(([Icon, title, prompt, hint]) => (
            <Button key={title} type="button" variant="ghost" onClick={() => setInput(prompt)}>
              <span className="title"><Icon className="size-4" /> {title}</span>
              <span className="hint">{hint}</span>
            </Button>
          ))}
        </div>}
        {messages.length > 0 && <div className="mx-auto max-w-3xl mt-2"><Button variant="ghost" size="icon" title="Limpar conversa" aria-label="Limpar conversa" onClick={handleClear}><Trash2 /></Button></div>}
      </div>
    </div>
  );
}
