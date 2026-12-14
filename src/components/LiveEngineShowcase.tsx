import { useState } from 'react';
import { Activity, ArrowRight, ShieldCheck, Sparkles, Zap } from 'lucide-react';

export function LiveEngineShowcase() {
  const [volume, setVolume] = useState<number>(80);
  const [ticket, setTicket] = useState<number>(185);

  const monthlyGross = volume * ticket * 30;
  const monthlySavings = Math.round(monthlyGross * 0.0406);
  const annualSavings = monthlySavings * 12;

  return (
    <section id="motor-codi" className="mt-10">
      <div className="overflow-hidden rounded-3xl border border-[#CBE0F2] bg-[#EBF4FB] p-6 text-[#0F172A] shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CBE0F2] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-white px-3 py-1 text-[11px] font-bold text-[#0369A1]">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Red CoDi® Banxico / SPEI 24/7
            </span>
            <span className="rounded-full border border-[#CBE0F2] bg-white/70 px-3 py-1 text-[11px] font-semibold text-slate-600">
              Movilidad Urbana
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-[#0284C7]" /> Liquidación &lt; 3 seg
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> HMAC-SHA256
            </span>
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-3 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0369A1]">
            <Activity className="h-3.5 w-3.5" />
            Motor CoDi® en Ruta
          </p>
          <div className="grid items-center gap-3 md:grid-cols-7">
            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-3.5">
              <div className="text-[10px] font-bold uppercase text-[#0284C7]">1. Origen</div>
              <div className="mt-1 text-xs font-bold">App Pasajero</div>
              <div className="mt-0.5 text-[11px] text-slate-500">QR o Push</div>
            </div>
            <div className="hidden items-center px-1 md:flex">
              <div className="flow-track w-full"><div className="flow-dot" /></div>
            </div>
            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-3.5">
              <div className="text-[10px] font-bold uppercase text-[#0284C7]">2. API pey</div>
              <div className="mt-1 text-xs font-bold">Orden CoDi®</div>
              <div className="mt-0.5 text-[11px] text-slate-500">Monto + propina</div>
            </div>
            <div className="hidden items-center px-1 md:flex">
              <div className="flow-track w-full"><div className="flow-dot" style={{ animationDelay: '0.7s' }} /></div>
            </div>
            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-3.5">
              <div className="text-[10px] font-bold uppercase text-[#0284C7]">3. Banxico</div>
              <div className="mt-1 text-xs font-bold">App Bancaria</div>
              <div className="mt-0.5 text-[11px] text-slate-500">SPEI $0.00</div>
            </div>
            <div className="hidden items-center px-1 md:flex">
              <div className="flow-track w-full"><div className="flow-dot" style={{ animationDelay: '1.4s' }} /></div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5">
              <div className="text-[10px] font-bold uppercase text-emerald-700">4. Billetera</div>
              <div className="mt-1 text-xs font-bold">Chofer 100% ✓</div>
              <div className="mt-0.5 text-[11px] text-emerald-800">Sin retenciones</div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-5 rounded-2xl border border-[#DCE5F0] bg-white p-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0284C7]">
              <Sparkles className="h-3.5 w-3.5" />
              Simulador de ahorro para flotilla vs tarjeta bancaria (4.06% IVA incl.)
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs text-slate-600">
                <span className="flex justify-between">
                  <span>Viajes al día</span>
                  <strong className="text-[#0F172A]">{volume}</strong>
                </span>
                <input
                  type="range"
                  min={10}
                  max={250}
                  step={10}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="mt-2 w-full cursor-pointer accent-[#0284C7]"
                />
              </label>
              <label className="block text-xs text-slate-600">
                <span className="flex justify-between">
                  <span>Tarifa promedio</span>
                  <strong className="text-[#0F172A]">${ticket.toLocaleString('es-MX')}</strong>
                </span>
                <input
                  type="range"
                  min={60}
                  max={600}
                  step={15}
                  value={ticket}
                  onChange={(e) => setTicket(Number(e.target.value))}
                  className="mt-2 w-full cursor-pointer accent-[#0284C7]"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#CBE0F2] bg-[#F4F9FD] p-4 lg:col-span-5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">Ahorro mensual</span>
              <span className="text-2xl font-extrabold text-emerald-700">
                ${monthlySavings.toLocaleString('es-MX')} MXN
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2 text-xs">
              <span className="text-slate-600">Ahorro anual proyectado</span>
              <span className="inline-flex items-center gap-1 font-bold text-[#0F172A]">
                <ArrowRight className="h-3 w-3 text-[#0284C7]" />
                ${annualSavings.toLocaleString('es-MX')} MXN/año
              </span>
            </div>
            <div className="mt-3 space-y-1.5 text-[10px] text-slate-600">
              <div className="flex items-center gap-2">
                <span className="w-20">CoDi® pey</span>
                <div className="h-2 flex-1 rounded-full bg-emerald-100">
                  <div className="h-2 w-2 rounded-full bg-emerald-600" />
                </div>
                <span className="font-bold text-emerald-700">$0.00</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-20">Tarjeta 4.06%</span>
                <div className="h-2 flex-1 rounded-full bg-rose-100">
                  <div className="h-2 w-full rounded-full bg-rose-500/80" />
                </div>
                <span className="font-bold text-rose-600">-${monthlySavings.toLocaleString('es-MX')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
