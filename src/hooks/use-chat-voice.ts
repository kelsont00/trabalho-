import { useEffect, useRef, useState } from 'react';

type RecognitionResult = { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> };
type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((event: RecognitionResult) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};
type Mode = 'dictate' | 'voice';

export function useChatVoice(options: {
  onSend: (text: string) => void; onInput: (text: string) => void; onError: (message: string | null) => void;
}) {
  const callbacks = useRef(options);
  callbacks.current = options;
  const recognition = useRef<Recognition | null>(null);
  const opened = useRef(false);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const [listening, setListening] = useState<Mode | null>(null);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [reply, setReply] = useState('');
  const [speaking, setSpeaking] = useState(false);

  const stop = () => {
    const rec = recognition.current;
    recognition.current = null;
    if (rec) { rec.onend = null; rec.onresult = null; rec.onerror = null; rec.abort(); }
    window.speechSynthesis?.cancel();
    utterance.current = null;
  };
  useEffect(() => () => { opened.current = false; stop(); }, []);

  const close = () => {
    opened.current = false; stop(); setListening(null); setSpeaking(false); setVoiceOpen(false);
  };
  const open = () => { opened.current = true; setVoiceOpen(true); callbacks.current.onError(null); };
  const speak = (text: string) => {
    if (!opened.current) return;
    setReply(text);
    if (!window.speechSynthesis) {
      callbacks.current.onError('Este navegador não consegue ler a resposta em voz alta. A resposta está abaixo.'); return;
    }
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text.replace(/[*#_`>]/g, ''));
    speech.lang = 'pt-PT';
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find((v) => v.lang === 'pt-PT') || voices.find((v) => v.lang.startsWith('pt'));
    if (voice) speech.voice = voice;
    speech.onend = () => { utterance.current = null; setSpeaking(false); };
    speech.onerror = (event) => {
      setSpeaking(false);
      if (event.error !== 'canceled' && event.error !== 'interrupted') callbacks.current.onError('Não foi possível reproduzir a voz. Podes ler a resposta abaixo.');
    };
    utterance.current = speech; setSpeaking(true);
    window.speechSynthesis.resume(); window.speechSynthesis.speak(speech);
  };
  const start = (mode: Mode, input: string) => {
    if (recognition.current) { recognition.current.stop(); return; }
    const browser = window as Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const SR = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!SR) { callbacks.current.onError('O teu navegador não suporta reconhecimento de voz. Experimenta o Chrome.'); return; }
    window.speechSynthesis?.cancel(); setSpeaking(false);
    const rec = new SR();
    rec.lang = 'pt-PT'; rec.interimResults = true; rec.continuous = false;
    const base = mode === 'dictate' && input ? input.trimEnd() + ' ' : '';
    let text = ''; let finished = false; let failed = false;
    const finish = () => {
      if (finished) return;
      finished = true; recognition.current = null; setListening(null);
      if (failed) return;
      const message = (base + text).trim();
      if (!message) { callbacks.current.onError('Não ouvi nenhuma palavra. Verifica o microfone e tenta falar novamente.'); return; }
      if (mode === 'voice' && opened.current) callbacks.current.onSend(message);
    };
    rec.onresult = (event) => {
      if (finished) return;
      text = Array.from(event.results).map((result) => result[0].transcript).join(' ');
      setTranscript(text); callbacks.current.onInput(base + text);
      if (Array.from(event.results).every((result) => result.isFinal)) { finish(); rec.stop(); }
    };
    rec.onerror = (event) => {
      if (finished) return;
      failed = true;
      const messages: Record<string, string> = {
        'not-allowed': 'Permite o acesso ao microfone nas definições do navegador e tenta novamente.',
        'audio-capture': 'Não foi encontrado um microfone disponível.',
        'no-speech': 'Não ouvi nenhuma palavra. Tenta falar novamente.',
        network: 'O reconhecimento de voz perdeu a ligação. Verifica a Internet e tenta novamente.',
      };
      if (event.error !== 'aborted') callbacks.current.onError(messages[event.error] || 'Não foi possível reconhecer a voz. Tenta novamente.');
      finish();
    };
    rec.onend = finish;
    recognition.current = rec; setListening(mode); setTranscript(''); setReply(''); callbacks.current.onError(null);
    try { rec.start(); } catch { failed = true; finish(); callbacks.current.onError('Não foi possível iniciar o microfone. Verifica a permissão e tenta novamente.'); }
  };
  return { listening, voiceOpen, transcript, reply, speaking, open, close, start, speak };
}