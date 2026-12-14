import { useCallback, useEffect, useState } from 'react';
import {
  CarFront,
  CheckCircle2,
  Code2,
  HelpCircle,
  MapPin,
  Navigation,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Wallet,
  Zap,
} from 'lucide-react';
import type { DriverSummary, RideCategory, RideRecord, RoutePreset } from '../shared/types';
import { LegalModal } from './components/LegalModals';
import { ProjectStorySection } from './components/ProjectStorySection';
import { LiveEngineShowcase } from './components/LiveEngineShowcase';

const GITHUB_REPO_URL = 'https://github.com/KelpieAP/viajeya';

function fmt(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export default function App() {
  const [view, setView] = useState<'passenger' | 'driver'>(() =>
    window.location.pathname.startsWith('/conductor') ? 'driver' : 'passenger'
  );
  const [demoMode, setDemoMode] = useState(true);
  const [peyMode, setPeyMode] = useState<'production' | 'sandbox'>('sandbox');
  const [routes, setRoutes] = useState<RoutePreset[]>([]);
  const [driver, setDriver] = useState<DriverSummary | null>(null);
  const [rides, setRides] = useState<RideRecord[]>([]);

  // Booking state
  const [selectedRouteId, setSelectedRouteId] = useState('roma-aicm');
  const [category, setCategory] = useState<RideCategory>('comfort');
  const [payMethod, setPayMethod] = useState<'qr' | 'push'>('qr');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [tipMxn, setTipMxn] = useState(0);

  // Active ride state
  const [currentRide, setCurrentRide] = useState<RideRecord | null>(null);
  const [rideProgress, setRideProgress] = useState(18);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [legalModal, setLegalModal] = useState<'privacy' | 'howto' | 'code' | null>(null);

  const switchView = (next: 'passenger' | 'driver') => {
    setView(next);
    const target = next === 'driver' ? '/conductor' : '/';
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
  };

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      const data = await res.json();
      if (data.peyMode) setPeyMode(data.peyMode);
      if (Array.isArray(data.routes)) setRoutes(data.routes);
      if (data.driver) setDriver(data.driver);
      if (Array.isArray(data.rides)) setRides(data.rides);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  // Animate car along SVG route when ride is in progress
  useEffect(() => {
    if (!currentRide || currentRide.status !== 'in_ride') return;
    setRideProgress(15);
    const id = setInterval(() => {
      setRideProgress((p) => (p >= 92 ? 92 : p + 8));
    }, 650);
    return () => clearInterval(id);
  }, [currentRide?.id, currentRide?.status]);

  // Poll payment confirmation when waiting for CoDi payment
  useEffect(() => {
    if (!currentRide || currentRide.status !== 'paying') return;
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/rides/${currentRide.id}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.ride) setCurrentRide(data.ride);
        if (data.driver) setDriver(data.driver);
        if (Array.isArray(data.rides)) setRides(data.rides);
      } catch {
        // ignore
      }
    }, 2500);
    return () => clearInterval(id);
  }, [currentRide?.id, currentRide?.status]);

  const activeRoute = routes.find((r) => r.id === selectedRouteId) || routes[0];
  const baseFare = activeRoute ? activeRoute.basePrices[category] : 155;

  const handleRequestRide = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/rides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          routeId: selectedRouteId,
          category,
          paymentMethod: payMethod,
          demoMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo pedir el viaje');
      setCurrentRide(data.ride);
      setTipMxn(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setLoading(false);
    }
  };

  const handleArriveAndCharge = async (overrideMethod?: 'qr' | 'push') => {
    if (!currentRide) return;
    const chosen = overrideMethod || payMethod;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/rides/${currentRide.id}/charge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod: chosen,
          phoneNumber: chosen === 'push' ? phoneNumber : undefined,
          tipMxn,
          demoMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error generando cobro CoDi');
      setRideProgress(100);
      setCurrentRide(data.ride);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error iniciando cobro');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulatePay = async () => {
    if (!currentRide) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/rides/${currentRide.id}/simulate-pay`, { method: 'POST' });
      const data = await res.json();
      if (data.ride) setCurrentRide(data.ride);
      if (data.driver) setDriver(data.driver);
      if (Array.isArray(data.rides)) setRides(data.rides);
    } finally {
      setLoading(false);
    }
  };

  const handleRate = async (stars: number) => {
    if (!currentRide) return;
    const res = await fetch(`/api/rides/${currentRide.id}/rate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: stars }),
    });
    const data = await res.json();
    if (data.ride) setCurrentRide(data.ride);
  };

  // Interpolate car coordinates along curved route (viewBox 0 0 320 150)
  const carProgress = currentRide ? (currentRide.status === 'in_ride' ? rideProgress : 100) : 12;
  const t = carProgress / 100;
  const carX = 42 + (272 - 42) * t;
  const carY = 108 - 64 * Math.sin(t * Math.PI * 0.65) - 34 * t;

  const displayedTotal = demoMode ? 0.01 : baseFare + tipMxn;
  const cardFeeExample = Number((baseFare * 0.036 + 3).toFixed(2));

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#111315]">
      {/* Minimal Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E6E5E0] bg-[#F7F7F5]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111315] text-emerald-400">
              <CarFront className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight">ViajeYa</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  CoDi® · $0 comisión
                </span>
              </div>
              <p className="text-[11px] text-[#57534E]">Movilidad integrada con pey ({peyMode})</p>
            </div>
          </div>

          <div className="inline-flex rounded-2xl border border-[#E6E5E0] bg-[#EAE8E1] p-1">
            <button
              type="button"
              onClick={() => switchView('passenger')}
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                view === 'passenger' ? 'bg-white text-[#111315] shadow-xs' : 'text-[#57534E]'
              }`}
            >
              App Pasajero
            </button>
            <button
              type="button"
              onClick={() => switchView('driver')}
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                view === 'driver' ? 'bg-white text-[#111315] shadow-xs' : 'text-[#57534E]'
              }`}
            >
              Vista Conductor
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDemoMode((d) => !d)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                demoMode
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-[#E6E5E0] bg-white text-[#57534E]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#059669]" />
              Demo $0.01: {demoMode ? 'ON' : 'OFF'}
            </button>

            <a
              href="https://youtu.be/XxqDrvcPOpo"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E5E0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111315] hover:bg-[#EAE8E1]"
            >
              <span>▶</span>
              Video Demo
            </a>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111315] px-3.5 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-zinc-800"
            >
              <Code2 className="h-3.5 w-3.5" />
              Código
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {/* Hero */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-[#E6E5E0] bg-white px-3 py-1 text-[11px] font-semibold text-[#57534E]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Hackatón México 2026 · Proyecto participante
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#111315] sm:text-4xl">
              Pide un viaje y págalo con CoDi® al llegar.
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-[#57534E]">
              Demo interactiva tipo DiDi/Uber donde el pasajero paga en 1 clic con{' '}
              <strong>pey</strong> y el conductor recibe el 100% de la tarifa al instante.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setLegalModal('howto')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E5E0] bg-white px-3.5 py-2 text-xs font-semibold text-[#111315] hover:bg-[#EAE8E1]"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#059669]" />
            Cómo funciona
          </button>
        </div>

        {/* Quick-start 3-step bar */}
        <div className="mb-6 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#E6E5E0] bg-white/90 px-4 py-2.5 text-xs font-medium text-[#57534E] shadow-2xs">
          <span className="font-bold text-[#111315]">Cómo probar en 3 pasos:</span>
          <span className="rounded-full bg-[#EAE8E1]/60 px-3 py-1">1. Elige ruta y pide tu viaje</span>
          <span className="text-[#A8A29E]">→</span>
          <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">2. Paga con CoDi® ($0.01 Demo)</span>
          <span className="text-[#A8A29E]">→</span>
          <span className="rounded-full bg-[#EAE8E1]/60 px-3 py-1">3. 100% acreditado al conductor al instante</span>
        </div>

        {view === 'passenger' ? (
          <div className="grid items-start gap-8 lg:grid-cols-12">
            {/* LEFT 6 COLS: REALISTIC INTERACTIVE SMARTPHONE MOCKUP */}
            <div className="flex justify-center lg:col-span-6">
              <div className="w-full max-w-[390px] overflow-hidden rounded-[40px] border-[7px] border-[#111315] bg-white shadow-2xl">
                {/* Phone Notch / Status Bar */}
                <div className="flex items-center justify-between bg-[#111315] px-6 py-2 text-[10px] font-semibold text-white">
                  <span>9:41</span>
                  <div className="h-3.5 w-20 rounded-full bg-zinc-800" />
                  <span>5G · CoDi®</span>
                </div>

                {/* Animated SVG City Map */}
                <div className="relative bg-[#EFF4F1] border-b border-[#E6E5E0]">
                  <svg viewBox="0 0 320 150" className="h-40 w-full">
                    {/* City Streets */}
                    <rect x="0" y="0" width="320" height="150" fill="#EFF4F1" />
                    <path
                      d="M0 35 H320 M0 75 H320 M0 115 H320 M55 0 V150 M125 0 V150 M200 0 V150 M270 0 V150"
                      stroke="#DFEAE4"
                      strokeWidth="3"
                    />
                    <rect x="135" y="42" width="55" height="26" rx="6" fill="#DCEEE3" />
                    <rect x="65" y="82" width="50" height="26" rx="6" fill="#DCEEE3" />

                    {/* Route Curve */}
                    <path
                      d="M42 108 Q 145 20 272 44"
                      fill="none"
                      stroke="#111315"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="6 5"
                    />

                    {/* Origin Pin */}
                    <circle cx="42" cy="108" r="7" fill="#10B981" />
                    <circle cx="42" cy="108" r="3" fill="#FFFFFF" />

                    {/* Destination Pin */}
                    <circle cx="272" cy="44" r="8" fill="#111315" />
                    <circle cx="272" cy="44" r="3.5" fill="#10B981" />

                    {/* Moving Car Marker */}
                    <g transform={`translate(${carX - 12}, ${carY - 10})`}>
                      <rect width="24" height="16" rx="6" fill="#111315" />
                      <circle cx="6" cy="15" r="2.5" fill="#10B981" />
                      <circle cx="18" cy="15" r="2.5" fill="#10B981" />
                      <rect x="5" y="3" width="14" height="5" rx="2" fill="#34D399" />
                    </g>
                  </svg>

                  {currentRide && (
                    <div className="absolute top-2.5 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#111315] shadow-xs">
                      {currentRide.status === 'in_ride'
                        ? `En camino · ${Math.round(rideProgress)}%`
                        : currentRide.status === 'paying'
                          ? 'Llegaste a tu destino'
                          : 'Viaje liquidado ✓'}
                    </div>
                  )}
                </div>

                {/* Phone Bottom Interactive Sheet */}
                <div className="p-5">
                  {!currentRide ? (
                    /* STAGE 1: BOOK RIDE */
                    <div className="space-y-4">
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-[#57534E]">
                          1. Selecciona tu ruta
                        </label>
                        <select
                          value={selectedRouteId}
                          onChange={(e) => setSelectedRouteId(e.target.value)}
                          className="mt-1.5 w-full rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] px-3.5 py-2.5 text-xs font-semibold"
                        >
                          {routes.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.origin} → {r.destination} ({r.distanceKm} km)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-[#57534E]">
                          2. Elige vehículo
                        </label>
                        <div className="mt-1.5 grid grid-cols-3 gap-2">
                          {(['express', 'comfort', 'xl'] as RideCategory[]).map((cat) => {
                            const price = activeRoute ? activeRoute.basePrices[cat] : 135;
                            const active = category === cat;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setCategory(cat)}
                                className={`cursor-pointer rounded-2xl border p-2.5 text-center transition ${
                                  active
                                    ? 'border-[#111315] bg-[#111315] text-white'
                                    : 'border-[#E6E5E0] bg-[#F7F7F5] text-[#111315]'
                                }`}
                              >
                                <div className="text-[11px] font-bold capitalize">{cat}</div>
                                <div className="mt-0.5 font-mono text-xs font-extrabold">
                                  ${demoMode ? '0.01' : price}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-[#57534E]">
                          3. Pagarás con CoDi® ($0 comisión)
                        </label>
                        <div className="mt-1.5 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setPayMethod('qr')}
                            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold ${
                              payMethod === 'qr'
                                ? 'border-[#059669] bg-emerald-50 text-emerald-900'
                                : 'border-[#E6E5E0] bg-white text-[#57534E]'
                            }`}
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            QR CoDi®
                          </button>
                          <button
                            type="button"
                            onClick={() => setPayMethod('push')}
                            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold ${
                              payMethod === 'push'
                                ? 'border-[#059669] bg-emerald-50 text-emerald-900'
                                : 'border-[#E6E5E0] bg-white text-[#57534E]'
                            }`}
                          >
                            <Smartphone className="h-3.5 w-3.5" />
                            CoDi® Push
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleRequestRide}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#111315] py-3.5 text-sm font-bold text-emerald-400 hover:bg-zinc-800 disabled:opacity-60"
                      >
                        <Navigation className="h-4 w-4" />
                        Pedir ViajeYa · {demoMode ? '$0.01 Demo' : `$${baseFare} MXN`}
                      </button>
                    </div>
                  ) : currentRide.status === 'in_ride' ? (
                    /* STAGE 2: IN RIDE */
                    <div className="space-y-4">
                      <div className="flex items-center justify-between rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-3.5">
                        <div>
                          <div className="text-xs font-bold text-[#111315]">
                            {currentRide.driverName} · {currentRide.driverRating}★
                          </div>
                          <div className="text-[11px] text-[#57534E]">
                            {currentRide.carLabel} · Placas {currentRide.plate}
                          </div>
                        </div>
                        <span className="rounded-lg bg-[#111315] px-2 py-1 font-mono text-[11px] font-bold text-emerald-400">
                          {currentRide.code}
                        </span>
                      </div>

                      <div className="text-xs text-[#57534E]">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#059669]" />
                          <span className="truncate font-medium text-[#111315]">
                            {currentRide.destination}
                          </span>
                        </div>
                      </div>

                      {payMethod === 'push' && (
                        <input
                          type="tel"
                          maxLength={10}
                          value={phoneNumber}
                          onChange={(e) =>
                            setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))
                          }
                          placeholder="Tu celular CoDi® (10 dígitos)"
                          className="w-full rounded-xl border border-[#E6E5E0] bg-[#F7F7F5] px-3 py-2 font-mono text-xs"
                        />
                      )}

                      <div>
                        <span className="text-[11px] font-semibold text-[#57534E]">
                          ¿Agregar propina para el conductor?
                        </span>
                        <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                          {[0, 10, 15, 20].map((tip) => (
                            <button
                              key={tip}
                              type="button"
                              onClick={() => setTipMxn(tip)}
                              className={`cursor-pointer rounded-xl border py-1.5 text-xs font-bold ${
                                tipMxn === tip
                                  ? 'border-[#111315] bg-[#111315] text-white'
                                  : 'border-[#E6E5E0] bg-white text-[#57534E]'
                              }`}
                            >
                              {tip === 0 ? 'Sin extra' : `+$${tip}`}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-950">
                        <div className="flex justify-between">
                          <span>Tarifa + propina</span>
                          <strong>{fmt(currentRide.fareMxn + tipMxn)} MXN</strong>
                        </div>
                        <div className="flex justify-between text-emerald-800">
                          <span>Comisión CoDi® (conductor 100%)</span>
                          <strong>$0.00 MXN</strong>
                        </div>
                      </div>

                      {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                          {error}
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleArriveAndCharge()}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#059669] py-3.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        <Zap className="h-4 w-4" />
                        Llegar a destino y cobrar con CoDi®
                      </button>
                    </div>
                  ) : currentRide.status === 'paying' ? (
                    /* STAGE 3: PAY WITH CODI */
                    <div className="space-y-4 text-center">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#111315]">Total del viaje</span>
                        <span className="rounded-full bg-emerald-100 px-3 py-0.5 font-mono font-bold text-emerald-900">
                          {fmt(currentRide.chargedAmountMxn)} MXN
                        </span>
                      </div>

                      {currentRide.paymentMethod === 'qr' && currentRide.qrDataUrl ? (
                        <div>
                          <div className="inline-block rounded-2xl border-2 border-[#111315] bg-white p-2.5">
                            <img
                              src={currentRide.qrDataUrl}
                              alt="QR CoDi ViajeYa"
                              className="h-44 w-44"
                            />
                          </div>
                          <p className="mt-2 text-xs font-semibold text-[#111315]">
                            Escanea desde tu app bancaria con CoDi®
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-5">
                          <Smartphone className="mx-auto h-8 w-8 text-[#059669]" />
                          <p className="mt-2 text-xs font-bold text-[#111315]">
                            CoDi® Push enviado al {currentRide.phoneMasked}
                          </p>
                          <p className="mt-1 text-[11px] text-[#57534E]">
                            Aprueba el cobro en tu notificación bancaria.
                          </p>
                        </div>
                      )}

                      <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#059669]">
                        <RefreshCw className="h-3 w-3 animate-spin" />
                        Esperando confirmación vía pey...
                      </div>

                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleSimulatePay}
                        className="w-full cursor-pointer rounded-xl border border-[#E6E5E0] bg-[#F7F7F5] py-2 text-xs font-semibold text-[#111315] hover:bg-[#EAE8E1]"
                      >
                        Simular pago aprobado (vista rápida)
                      </button>
                    </div>
                  ) : (
                    /* STAGE 4: PAID + RATING */
                    <div className="space-y-4 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                        <CheckCircle2 className="h-7 w-7" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-[#111315]">¡Viaje pagado con CoDi®!</h3>
                        <p className="mt-0.5 text-xs text-[#57534E]">
                          Confirmado ({currentRide.paidVia || 'webhook'}) · Comisión:{' '}
                          <strong className="text-[#059669]">$0.00 MXN</strong>
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-3">
                        <p className="text-[11px] font-semibold text-[#57534E]">
                          Califica a {currentRide.driverName}
                        </p>
                        <div className="mt-1.5 flex justify-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => handleRate(s)}
                              className="cursor-pointer p-1"
                            >
                              <Star
                                className={`h-5 w-5 ${
                                  (currentRide.rating ?? 0) >= s
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-300'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(
                            `Recibo ViajeYa (${currentRide.routeLabel}): $${currentRide.chargedAmountMxn.toFixed(2)} MXN pagados con CoDi® ($0 comisión) · Folio ${currentRide.code}`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-xs font-bold text-emerald-900"
                        >
                          WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="cursor-pointer rounded-xl border border-[#E6E5E0] bg-white py-2 text-xs font-bold text-[#111315]"
                        >
                          Imprimir recibo
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => switchView('driver')}
                          className="cursor-pointer rounded-xl border border-[#E6E5E0] bg-white py-2.5 text-xs font-bold text-[#111315]"
                        >
                          Ver en Conductor
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentRide(null)}
                          className="cursor-pointer rounded-xl bg-[#111315] py-2.5 text-xs font-bold text-emerald-400"
                        >
                          Nuevo viaje
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT 6 COLS: CALM SUMMARY & VALUE COMPARISON */}
            <div className="space-y-5 lg:col-span-6">
              <div className="rounded-3xl border border-[#E6E5E0] bg-white p-6 shadow-2xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#059669]">
                  Comparativa por viaje
                </span>
                <h2 className="mt-1 text-xl font-bold text-[#111315]">
                  ¿Qué gana la plataforma de movilidad con CoDi®?
                </h2>

                <div className="mt-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <div>
                      <p className="font-bold text-[#111315]">Pagando con CoDi® vía pey</p>
                      <p className="text-[#57534E]">Acreditación directa sin tarjeta</p>
                    </div>
                    <div className="text-right font-mono">
                      <span className="block text-base font-extrabold text-[#059669]">
                        $0.00 comisión
                      </span>
                      <span className="text-[11px] text-emerald-800">
                        Total: {fmt(displayedTotal)} MXN
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl border border-[#E6E5E0] bg-[#F7F7F5] p-4">
                    <div>
                      <p className="font-bold text-[#111315]">Tarjeta bancaria tradicional</p>
                      <p className="text-[#57534E]">~3.6% + $3.00 MXN por viaje</p>
                    </div>
                    <div className="text-right font-mono">
                      <span className="block text-base font-bold text-rose-600">
                        -${cardFeeExample.toFixed(2)} MXN
                      </span>
                      <span className="text-[11px] text-[#57534E]">merma por transacción</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-[#E6E5E0] bg-white p-6 shadow-2xs">
                <h3 className="text-sm font-bold text-[#111315]">Cómo probarlo en 20 segundos</h3>
                <ol className="mt-3 space-y-2 text-xs text-[#57534E]">
                  <li>
                    <strong>1.</strong> Elige una ruta dentro del teléfono y presiona{' '}
                    <strong>Pedir ViajeYa</strong>.
                  </li>
                  <li>
                    <strong>2.</strong> Toca <strong>Llegar a destino y cobrar con CoDi®</strong>{' '}
                    para generar el cobro real en <code className="font-mono">api.pey.mx</code>.
                  </li>
                  <li>
                    <strong>3.</strong> Escanea el QR desde tu banco o usa{' '}
                    <strong>Simular pago aprobado</strong> y revisa el depósito en{' '}
                    <strong>Vista Conductor</strong>.
                  </li>
                </ol>
              </div>
            </div>
          </div>
        ) : (
          /* DRIVER WALLET VIEW (/conductor) */
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#E6E5E0] bg-white p-5 shadow-2xs">
                <div className="flex items-center gap-1.5 text-xs text-[#57534E]">
                  <Wallet className="h-4 w-4 text-[#059669]" />
                  Ganado hoy (100% tuyo)
                </div>
                <div className="mt-1.5 text-2xl font-extrabold text-[#111315]">
                  {fmt(driver?.earningsTodayMxn ?? 0)}
                </div>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-2xs">
                <div className="flex items-center gap-1.5 text-xs text-emerald-800">
                  <ShieldCheck className="h-4 w-4 text-[#059669]" />
                  Comisiones ahorradas
                </div>
                <div className="mt-1.5 text-2xl font-extrabold text-[#059669]">
                  {fmt(driver?.commissionSavedMxn ?? 0)}
                </div>
              </div>
              <div className="rounded-2xl border border-[#E6E5E0] bg-white p-5 shadow-2xs">
                <div className="text-xs text-[#57534E]">Viajes cobrados CoDi®</div>
                <div className="mt-1.5 text-2xl font-extrabold text-[#111315]">
                  {driver?.tripsToday ?? 0}
                </div>
              </div>
              <div className="rounded-2xl border border-[#E6E5E0] bg-white p-5 shadow-2xs">
                <div className="text-xs text-[#57534E]">Calificación</div>
                <div className="mt-1.5 text-2xl font-extrabold text-[#111315]">
                  {driver?.rating ?? 4.9} ★
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-[#E6E5E0] bg-white shadow-2xs">
              <div className="border-b border-[#E6E5E0] px-6 py-4">
                <h2 className="text-sm font-bold text-[#111315]">
                  Historial de cobros de {driver?.driverName || 'Carlos Mendoza'}
                </h2>
              </div>
              <div className="divide-y divide-[#F2EFE9]">
                {rides.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#111315]">{r.code}</span>
                        <span className="text-xs font-semibold text-[#111315]">
                          {r.origin} → {r.destination}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#57534E]">
                        {r.categoryLabel} · Método CoDi® {r.paymentMethod.toUpperCase()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-bold text-[#111315]">
                        {fmt(r.totalFareMxn)} MXN
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          r.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {r.status === 'paid' ? 'Depositado ✓' : 'En proceso'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <LiveEngineShowcase />
        <ProjectStorySection
          githubRepoUrl={GITHUB_REPO_URL}
          onOpenCodeModal={() => setLegalModal('code')}
        />
      </main>

      <footer className="mt-14 border-t border-[#E6E5E0] bg-white/70 py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#57534E]">
          <div className="space-y-1">
            <p className="font-medium text-[#111315]">
              Proyecto desarrollado para el <strong>Hackatón México 2026</strong> · Creado por{' '}
              <strong>Kelpie Alcalá</strong>.
            </p>
            <p className="text-[11px]">
              <strong>ViajeYa</strong> integra pagos CoDi® mediante el API de pey. No es un producto
              oficial de pey ni de Banco de México. Rutas, conductores y viajes precargados son
              ficticios para demostración.
            </p>
          </div>
          <div className="flex items-center gap-4 font-semibold text-[#111315]">
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="cursor-pointer hover:underline"
            >
              Aviso de Privacidad
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('howto')}
              className="cursor-pointer hover:underline"
            >
              Cómo funciona
            </button>
          </div>
        </div>
      </footer>

      {legalModal && (
        <LegalModal
          mode={legalModal}
          githubRepoUrl={GITHUB_REPO_URL}
          onClose={() => setLegalModal(null)}
        />
      )}
    </div>
  );
}
