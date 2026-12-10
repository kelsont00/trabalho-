import { useRef } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { validatePhoto } from '@/lib/photo-files';

export default function PhotoAttachment({ file, preview, onChange, onError, disabled }: {
  file: File | null; preview: string; onChange: (file: File | null) => void; onError: (message: string) => void; disabled: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  return <div className="flex items-center gap-3 min-w-0">
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Escolher fotografia" className="hidden" disabled={disabled} onChange={(e) => {
      const next = e.target.files?.[0]; e.target.value = '';
      if (!next) return;
      try { validatePhoto(next); onChange(next); } catch (error) { onError(error instanceof Error ? error.message : 'Não foi possível abrir a fotografia.'); }
    }} />
    <Button type="button" variant="ghost" size="icon" title="Anexar fotografia" aria-label="Anexar fotografia" disabled={disabled} onClick={() => input.current?.click()}><Plus /></Button>
    {file && <div className="flex min-w-0 items-center gap-2">
      <img src={preview} alt="Fotografia anexada" className="size-14 rounded-md object-cover" />
      <span className="truncate max-w-40 text-xs text-boss-muted">{file.name}</span>
      <Button type="button" variant="ghost" size="icon" disabled={disabled} title="Remover fotografia" aria-label="Remover fotografia" onClick={() => onChange(null)}><X /></Button>
    </div>}
  </div>;
}