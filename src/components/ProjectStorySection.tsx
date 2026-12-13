import { CarFront, CheckCircle2, Code2, Gauge, Landmark, ShieldCheck, Smartphone, Users } from 'lucide-react';

interface ProjectStorySectionProps {
  githubRepoUrl?: string;
  onOpenCodeModal: () => void;
}

export function ProjectStorySection({ githubRepoUrl, onOpenCodeModal }: ProjectStorySectionProps) {
  return (
    <section className="mx-auto mt-14 max-w-5xl">
      <details className="group rounded-3xl border border-[#E6E5E0] bg-white/85 px-6 py-4 shadow-2xs">
        <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-[#57534E] select-none">
          <span>Historia, arquitectura y próximos pasos de ViajeYa</span>
          <span className="rounded-full bg-[#EAE8E1] px-3 py-1 text-[11px] font-bold text-[#111315] group-open:hidden">Ver detalles</span>
          <span className="hidden rounded-full bg-[#EAE8E1] px-3 py-1 text-[11px] font-bold text-[#111315] group-open:inline">Ocultar</span>
        </summary>
        <div className="mt-6 space-y-6">
      <div className="rounded-3xl border border-[#E6E5E0] bg-white p-7 shadow-2xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
          ¿Por qué nace ViajeYa?
        </span>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#111315]">
          Movilidad en México sin efectivo ni comisiones del 3.6% por viaje.
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#57534E]">
          En apps de transporte, millones de viajes siguen pagándose en efectivo por desconfianza o
          falta de tarjeta, mientras los pagos con tarjeta descuentan comisiones en cada recorrido.
          Con <strong>ViajeYa + CoDi® vía pey</strong>, el pasajero autoriza el pago al llegar en
          1 clic y el conductor recibe el 100% directo en su cuenta.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-4">
            <ShieldCheck className="h-5 w-5 text-[#059669]" />
            <h3 className="mt-2.5 text-sm font-bold text-[#111315]">
              100% íntegro para el conductor
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
              Cero retenciones por pasarela de tarjeta (~3.6% + tarifa fija) y liquidación al
              instante de banco a banco.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-4">
            <Smartphone className="h-5 w-5 text-[#111315]" />
            <h3 className="mt-2.5 text-sm font-bold text-[#111315]">
              Adiós al "no traigo cambio"
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
              Funciona con CoDi® Push al celular del pasajero o con QR dinámico en la pantalla del
              conductor al terminar la ruta.
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            <h3 className="mt-2.5 text-sm font-bold text-[#111315]">
              Confirmación en tiempo real
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
              El webhook firmado de pey libera el recibo y actualiza la billetera del conductor en
              cuanto se aprueba en el banco.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-[#E6E5E0] bg-white p-7 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#57534E]">
              <Gauge className="h-3.5 w-3.5 text-[#059669]" />
              Próximas actualizaciones
            </span>
            <h3 className="mt-1 text-xl font-bold text-[#111315]">
              Pagos inteligentes para flotillas y movilidad urbana
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Hoy en vivo: Mapa interactivo + CoDi® Push/QR + Vista Conductor
            </span>
            {githubRepoUrl ? (
              <a
                href={githubRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-3.5 py-1.5 text-xs font-bold text-emerald-400 hover:bg-zinc-800"
              >
                <Code2 className="h-3.5 w-3.5" />
                Ver el código
              </a>
            ) : (
              <button
                type="button"
                onClick={onOpenCodeModal}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#111315] px-3.5 py-1.5 text-xs font-bold text-emerald-400 hover:bg-zinc-800"
              >
                <Code2 className="h-3.5 w-3.5" />
                Ver el código
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111315]">
              <Landmark className="h-4 w-4 text-[#059669]" />
              Dispersión directa a CLABE del chofer
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              Cada conductor registra su CLABE vía <code className="font-mono">POST /bank-account</code>{' '}
              para recibir tarifa y propina al instante.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111315]">
              <Users className="h-4 w-4 text-[#059669]" />
              Dividir tarifa entre pasajeros
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              Uso de Payment Links multi-pago para que 2 o más amigos liquiden su parte del viaje
              por CoDi®.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111315]">
              <CarFront className="h-4 w-4 text-[#059669]" />
              Viajes corporativos automatizados
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              Conciliación automática de traslados de empleados con reporte mensual y facturación
              inmediata.
            </p>
          </div>
        </div>
      </div>
        </div>
      </details>
    </section>
  );
}
