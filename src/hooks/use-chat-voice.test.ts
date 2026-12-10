import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useChatVoice } from './use-chat-voice';

class Recognition {
  static current: Recognition | undefined;
  lang = ''; interimResults = false; continuous = false;
  onresult: ((event: { results: { isFinal: boolean; 0: { transcript: string } }[] }) => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  constructor() { Recognition.current = this; }
  start = vi.fn(); stop = vi.fn(() => this.onend?.()); abort = vi.fn(() => this.onend?.());
}
function setup() {
  vi.stubGlobal('SpeechRecognition', Recognition);
  const callbacks = { onSend: vi.fn(), onInput: vi.fn(), onError: vi.fn() };
  const hook = renderHook(() => useChatVoice(callbacks));
  act(() => { hook.result.current.open(); });
  act(() => { hook.result.current.start('voice', 'texto antigo'); });
  return { ...hook, callbacks };
}
afterEach(() => { vi.unstubAllGlobals(); });
describe('voice conversation', () => {
  it('sends final speech once without old input or waiting for onend', () => {
    const { callbacks } = setup();
    act(() => Recognition.current?.onresult?.({ results: [{ isFinal: true, 0: { transcript: 'Olá BOSS' } }] }));
    act(() => Recognition.current?.onend?.());
    expect(callbacks.onSend).toHaveBeenCalledExactlyOnceWith('Olá BOSS');
  });
  it('does not send recognized words after the user closes voice', () => {
    const { result, callbacks } = setup();
    act(() => Recognition.current?.onresult?.({ results: [{ isFinal: false, 0: { transcript: 'Cancelar' } }] }));
    act(() => result.current.close());
    act(() => Recognition.current?.onend?.());
    expect(callbacks.onSend).not.toHaveBeenCalled();
  });
  it('clears listening and reports denied microphone permission', () => {
    const { result, callbacks } = setup();
    act(() => Recognition.current?.onerror?.({ error: 'not-allowed' }));
    expect(result.current.listening).toBe(null);
    expect(callbacks.onError).toHaveBeenLastCalledWith('Permite o acesso ao microfone nas definições do navegador e tenta novamente.');
    expect(callbacks.onSend).not.toHaveBeenCalled();
  });
  it('reads an actual reply only while the voice screen remains open', () => {
    const speak = vi.fn();
    vi.stubGlobal('speechSynthesis', { cancel: vi.fn(), resume: vi.fn(), getVoices: () => [], speak });
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
    const { result } = setup();
    act(() => result.current.speak('Olá, posso ajudar.'));
    expect(speak).toHaveBeenCalledWith(expect.objectContaining({ text: 'Olá, posso ajudar.', lang: 'pt-PT' }));
    act(() => result.current.close());
    act(() => result.current.speak('Resposta tardia'));
    expect(speak).toHaveBeenCalledTimes(1);
  });
});