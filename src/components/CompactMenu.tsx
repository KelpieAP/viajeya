import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Code2, HelpCircle, Menu, Play, ShieldCheck } from 'lucide-react';

interface CompactMenuProps {
  isDemoPesoMode: boolean;
  onToggleDemoPeso: () => void;
  peyMode?: string;
  videoUrl: string;
  githubRepoUrl?: string;
  onOpenHowTo: () => void;
  onOpenCode: () => void;
  onOpenPrivacy: () => void;
  buttonClassName?: string;
  panelClassName?: string;
}

export function CompactMenu({
  isDemoPesoMode,
  onToggleDemoPeso,
  peyMode,
  videoUrl,
  githubRepoUrl,
  onOpenHowTo,
  onOpenCode,
  onOpenPrivacy,
  buttonClassName = 'border-slate-200 bg-[#0F172A] text-white hover:bg-slate-800',
  panelClassName = 'border-[#DCE5F0] bg-white text-[#0F172A]',
}: CompactMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${buttonClassName}`}
      >
        <Menu className="h-3.5 w-3.5" />
        <span>Menú</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          className={`absolute right-0 z-50 mt-2 w-64 origin-top-right rounded-2xl border p-2 shadow-xl ${panelClassName}`}
        >
          <button
            type="button"
            onClick={onToggleDemoPeso}
            className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-slate-100"
          >
            <span className="flex flex-col text-left leading-tight">
              <span>Modo Jurado ($0.01 MXN)</span>
              <span className="text-[10px] font-normal opacity-70">QR/Push real sin registro</span>
            </span>
            <span
              className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold ${
                isDemoPesoMode ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {isDemoPesoMode ? 'Activo' : 'Monto real'}
            </span>
          </button>

          {peyMode && (
            <div className="flex items-center justify-between rounded-xl px-3 py-1.5 text-[11px] text-slate-500">
              <span>Red CoDi® / pey</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <span className={`h-1.5 w-1.5 rounded-full ${peyMode === 'production' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {peyMode === 'production' ? 'Producción en vivo' : 'Sandbox'}
              </span>
            </div>
          )}

          <div className="my-1.5 border-t border-slate-100" />

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onOpenHowTo();
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-slate-100"
          >
            <HelpCircle className="h-3.5 w-3.5 text-sky-600" />
            <span>Cómo funciona</span>
          </button>

          <a
            href={videoUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium hover:bg-slate-100"
          >
            <Play className="h-3.5 w-3.5 text-sky-600" />
            <span>Video Demo (YouTube)</span>
          </a>

          {githubRepoUrl ? (
            <a
              href={githubRepoUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium hover:bg-slate-100"
            >
              <Code2 className="h-3.5 w-3.5 text-sky-600" />
              <span>Ver el código</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenCode();
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-slate-100"
            >
              <Code2 className="h-3.5 w-3.5 text-sky-600" />
              <span>Ver el código</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onOpenPrivacy();
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-slate-100"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-sky-600" />
            <span>Aviso de Privacidad</span>
          </button>
        </div>
      )}
    </div>
  );
}
