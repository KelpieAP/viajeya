import { useEffect } from 'react';
import { Code2, ExternalLink, X } from 'lucide-react';

interface LegalModalProps {
  mode: 'privacy' | 'howto' | 'code';
  githubRepoUrl?: string;
  onClose: () => void;
}

export function LegalModal({ mode, githubRepoUrl, onClose }: LegalModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[90] flex items-center justify-center bg-[#111315]/50 p-4 backdrop-blur-xs">
      <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E6E5E0] bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="sticky top-0 float-right cursor-pointer rounded-full border border-[#E6E5E0] bg-[#F7F7F5] p-1.5 text-[#111315] hover:bg-[#EAE8E1]"
        >
          <X className="h-4 w-4" />
        </button>

        {mode === 'privacy' ? (
          <div className="space-y-3 text-xs leading-relaxed text-[#57534E]">
            <h3 className="text-2xl font-bold text-[#111315]">Aviso de Privacidad · ViajeYa</h3>
            <p>
              De conformidad con la Ley Federal de Protección de Datos Personales en Posesión de
              los Particulares (LFPDPPP), <strong>ViajeYa</strong> informa que la ruta simulada,
              tarifa y número celular a 10 dígitos (únicamente al elegir CoDi® Push) se utilizan de
              forma exclusiva para procesar el cobro del viaje dentro de esta demostración.
            </p>
            <p>
              Los pagos se ejecutan de banco a banco mediante el API de <strong>pey</strong> y la
              red <strong>CoDi®</strong> de Banco de México. ViajeYa no recopila contraseñas
              bancarias ni números de tarjeta.
            </p>
            <p>
              Los conductores, placas y rutas precargados son ficticios para fines de demostración
              en el Hackatón México 2026.
            </p>
            <p>
              <strong>Sin custodia de fondos:</strong> los cobros se liquidan directamente de cuenta a cuenta vía <strong>Banxico CoDi® / SPEI</strong> mediante la API de <strong>pey</strong> ($0.00 comisión bancaria), conforme a los lineamientos de interoperabilidad CoDi® y cumplimiento LFPDPPP.
            </p>
            <p>
              <strong>Analítica anónima de usabilidad:</strong> utilizamos Microsoft Clarity con enmascaramiento estricto de campos únicamente para analizar navegación y mejorar la experiencia de la demostración; nunca se capturan números telefónicos, RFC, CLABE ni datos bancarios.
            </p>
          </div>
        ) : mode === 'code' ? (
          <div className="space-y-4 text-xs leading-relaxed text-[#57534E]">
            <div className="flex items-center gap-2 text-[#111315]">
              <Code2 className="h-4 w-4 text-[#059669]" />
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Arquitectura técnica · ViajeYa
              </span>
            </div>
            <h3 className="text-2xl font-bold text-[#111315]">Cómo está construido ViajeYa</h3>
            <div className="space-y-2.5">
              <div className="rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-3.5">
                <p className="font-bold text-[#111315]">1. Flujo DiDi/Uber en vivo</p>
                <p className="mt-1">
                  Crea traslados con <code className="font-mono">POST /api/rides</code> y anima la
                  ruta en mapa SVG hasta activar el cobro al llegar al destino.
                </p>
              </div>
              <div className="rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-3.5">
                <p className="font-bold text-[#111315]">2. Cobro CoDi® Push y QR vía pey</p>
                <p className="mt-1">
                  Conecta con <code className="font-mono">POST /codi/pn</code> y{' '}
                  <code className="font-mono">POST /codi/qr</code> con webhooks firmados{' '}
                  <code className="font-mono">standardwebhooks</code> e idempotencia.
                </p>
              </div>
              <div className="rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-3.5">
                <p className="font-bold text-[#111315]">3. Billetera del Conductor en vivo</p>
                <p className="mt-1">
                  Calcula ingresos netos a $0.00 comisión bancaria en{' '}
                  <code className="font-mono">/conductor</code> y guarda calificación 5★.
                </p>
              </div>
            </div>
            {githubRepoUrl && (
              <a
                href={githubRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#111315] py-3 text-xs font-bold text-emerald-400 hover:bg-zinc-800"
              >
                Abrir repositorio en GitHub
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        ) : (
          <div className="space-y-4 text-xs leading-relaxed text-[#57534E]">
            <h3 className="text-2xl font-bold text-[#111315]">¿Cómo funciona ViajeYa?</h3>
            <div className="space-y-3">
              <div className="rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-3.5">
                <p className="font-bold text-[#111315]">1. Pide tu viaje</p>
                <p className="mt-1">
                  Elige destino, categoría (Express, Confort o XL) y método CoDi® Push o QR.
                </p>
              </div>
              <div className="rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-3.5">
                <p className="font-bold text-[#111315]">2. Recorrido en tiempo real</p>
                <p className="mt-1">
                  Observa el auto avanzar sobre el mapa y toca{' '}
                  <strong>Llegar y cobrar con CoDi®</strong> para lanzar el cobro.
                </p>
              </div>
              <div className="rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-3.5">
                <p className="font-bold text-[#111315]">3. Paga en 1 clic y califica</p>
                <p className="mt-1">
                  Aprueba el cobro ($0.01 en Demo) y revisa en <strong>Vista Conductor</strong> el
                  abono íntegro a $0.00 comisión.
                </p>
              </div>
            </div>
          </div>
        )}
        <div className="mt-5 flex justify-end border-t border-black/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
