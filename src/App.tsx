import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CarFront,
  CheckCircle2,
  MapPin,
  Navigation,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Star,
  Wallet,
  Zap,
} from 'lucide-react';
import type { DriverSummary, RideCategory, RideRecord, RoutePreset } from '../shared/types';
import { LegalModal } from './components/LegalModals';
import { ProjectStorySection } from './components/ProjectStorySection';
import { CompactMenu } from './components/CompactMenu';
import { RevealSection } from './components/RevealSection';
import { ReceiptModal } from './components/ReceiptModal';

const GITHUB_REPO_URL = 'https://github.com/KelpieAP/viajeya';

function fmt(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export default function App() {
  const [view, setView] = useState<'passenger' | 'driver'>(() =>
    window.location.pathname.startsWith('/conductor') ? 'driver' : 'passenger'
  );
  const [demoMode, setDemoMode] = useState(true);
  const [testingIdempId, setTestingIdempId] = useState<string | null>(null);
  const [driverFilter, setDriverFilter] = useState<'all' | 'live' | 'demo'>('all');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast((c) => (c?.text === text ? null : c)), 4000);
  };
  const [peyMode, setPeyMode] = useState<'production' | 'sandbox'>('sandbox');
  const [routes, setRoutes] = useState<RoutePreset[]>([]);
  const [driver, setDriver] = useState<DriverSummary | null>(null);
  const [rides, setRides] = useState<RideRecord[]>([]);

  const [selectedRouteId, setSelectedRouteId] = useState('roma-aicm');
  const [category, setCategory] = useState<RideCategory>('comfort');
  const [payMethod, setPayMethod] = useState<'qr' | 'push'>('qr');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [tipMxn, setTipMxn] = useState(0);

  const [currentRide, setCurrentRide] = useState<RideRecord | null>(null);
  const [rideProgress, setRideProgress] = useState(18);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [legalModal, setLegalModal] = useState<'privacy' | 'howto' | 'code' | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const autoChargedRideIdRef = useRef<string | null>(null);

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

  useEffect(() => {
    if (!currentRide || currentRide.status !== 'in_ride') return;
    setRideProgress(20);
    const id = setInterval(() => {
      setRideProgress((p) => (p >= 100 ? 100 : Math.min(100, p + 10)));
    }, 550);
    return () => clearInterval(id);
  }, [currentRide?.id, currentRide?.status]);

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
      document.getElementById('pasajero-stage')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setLoading(false);
    }
  };

  const handleArriveAndCharge = useCallback(async (overrideMethod?: 'qr' | 'push') => {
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
  }, [currentRide, demoMode, payMethod, phoneNumber, tipMxn]);

  useEffect(() => {
    if (!currentRide || currentRide.status !== 'in_ride' || rideProgress < 100 || loading) return;
    if (autoChargedRideIdRef.current === currentRide.id) return;
    if (payMethod === 'push' && phoneNumber.replace(/\D/g, '').length < 10) return;
    autoChargedRideIdRef.current = currentRide.id;
    void handleArriveAndCharge();
  }, [currentRide, handleArriveAndCharge, loading, payMethod, phoneNumber, rideProgress]);

  const handleSimulatePay = async () => {
    if (!currentRide) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/rides/${currentRide.id}/simulate-pay`, { method: 'POST' });
      const data = await res.json();
      if (data.ride) setCurrentRide(data.ride);
      if (data.driver) setDriver(data.driver);
      if (Array.isArray(data.rides)) setRides(data.rides);
      showToast('ok', '¡Viaje liquidado vía CoDi® sin comisiones!');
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
    if (data.ride) {
      setCurrentRide(data.ride);
      showToast('ok', `Calificación de ${stars}★ guardada.`);
    }
  };

  const handleTestIdempotency = async (rideId: string) => {
    setTestingIdempId(rideId);
    try {
      const res = await fetch(`/api/rides/${rideId}/test-idempotency`, { method: 'POST' });
      const data = await res.json();
      if (Array.isArray(data.rides)) setRides(data.rides);
      showToast('ok', 'Webhook duplicado bloqueado por idempotencia (sin doble cobro).');
    } finally {
      setTestingIdempId(null);
    }
  };

  const carProgress = currentRide ? (currentRide.status === 'in_ride' ? rideProgress : 100) : 20;
  const t = carProgress / 100;
  const carX = 42 + (272 - 42) * t;
  const carY = 108 - 64 * Math.sin(t * Math.PI * 0.65) - 34 * t;

  const displayedTotal = demoMode ? 0.01 : baseFare + tipMxn;
  const cardFeeExample = Number((baseFare * 0.036 + 3).toFixed(2));

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#0F172A]">
      {toast && (
        <div role="status" aria-live="polite" className="pointer-events-auto fixed bottom-5 right-5 z-[80] max-w-sm rounded-2xl border border-[#DCE5F0] bg-white px-4 py-3 text-xs font-semibold shadow-xl">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${toast.type === 'ok' ? 'bg-emerald-600' : 'bg-rose-600'}`} />
            <span>{toast.text}</span>
          </div>
        </div>
      )}
      {/* Full-Bleed Urban Mobility Map Hero */}
      <section className="relative overflow-hidden border-b border-[#D8E2EE] bg-[#E6EEF7]">
        {/* Full-width SVG City Map Canvas */}
        <svg
          viewBox="0 0 1360 640"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="1360" height="640" fill="#E6EEF7" />
          <g stroke="#FFFFFF" strokeWidth="14" fill="none" opacity="0.9">
            <path d="M-40 160 L1400 110" />
            <path d="M-40 340 L1400 280" />
            <path d="M-40 530 L1400 470" />
            <path d="M220 -20 L180 680" />
            <path d="M540 -20 L590 680" />
            <path d="M880 -20 L840 680" />
            <path d="M1180 -20 L1220 680" />
          </g>
          <rect x="640" y="140" width="170" height="105" rx="14" fill="#D5EAD9" />
          <rect x="920" y="310" width="210" height="125" rx="14" fill="#D5EAD9" />
          <path
            d="M720 420 C 800 385, 845 270, 945 240 C 1020 218, 1100 195, 1185 170"
            stroke="#0284C7"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M720 420 C 800 385, 845 270, 945 240 C 1020 218, 1100 195, 1185 170"
            stroke="#38BDF8"
            strokeWidth="3.5"
            fill="none"
            className="route-flow-dash"
          />
          <circle cx="720" cy="420" r="18" fill="#0284C7" opacity="0.25" className="beacon-ping" />
          <circle cx="720" cy="420" r="11" fill="#0F172A" stroke="#FFFFFF" strokeWidth="4" />
          <circle cx="1185" cy="170" r="18" fill="#10B981" opacity="0.25" className="beacon-ping" />
          <circle cx="1185" cy="170" r="12" fill="#10B981" stroke="#FFFFFF" strokeWidth="4" />
          <rect x="845" y="205" width="132" height="32" rx="16" fill="#0F172A" />
          <text
            x="911"
            y="225"
            fill="#FFFFFF"
            fontSize="12"
            fontWeight="700"
            textAnchor="middle"
            fontFamily="Inter, sans-serif"
          >
            {activeRoute ? `${activeRoute.distanceKm} km · CoDi®` : '22 min · 11.4 km'}
          </text>
        </svg>

        {/* Floating Pill Top Bar */}
        <header className="relative z-20 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-10">
          <div className="flex items-center gap-3 rounded-full border border-[#DCE5F0] bg-white/92 px-4 py-2 shadow-sm backdrop-blur-md">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0F172A] text-sky-400">
              <CarFront className="h-4 w-4" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight">ViajeYa</span>
            <span className="hidden text-xs text-slate-500 sm:inline">· CDMX Movilidad CoDi®</span>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-[#DCE5F0] bg-white/92 p-1.5 shadow-sm backdrop-blur-md">
            <button
              type="button"
              onClick={() => switchView('passenger')}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                view === 'passenger' ? 'bg-[#0284C7] text-white' : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              Ruta en vivo
            </button>
            <button
              type="button"
              onClick={() => switchView('driver')}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                view === 'driver' ? 'bg-[#0284C7] text-white' : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              Conductor 100%
            </button>
            <CompactMenu
              isDemoPesoMode={demoMode}
              onToggleDemoPeso={() => {
                setDemoMode((d) => {
                  const next = !d;
                  showToast('ok', next ? 'Modo Jurado ($0.01 MXN) activado.' : 'Modo Monto Real activado.');
                  return next;
                });
              }}
              peyMode={peyMode}
              videoUrl="https://youtu.be/PYagfoClCuA"
              githubRepoUrl={GITHUB_REPO_URL}
              onOpenHowTo={() => setLegalModal('howto')}
              onOpenCode={() => setLegalModal('code')}
              onOpenPrivacy={() => setLegalModal('privacy')}
            />
          </div>
        </header>

        {/* Floating Ride Picker Card on Left + Unit Badge on Bottom Right */}
        <div className="relative z-10 mx-auto max-w-7xl px-5 pt-4 pb-12 sm:px-10 lg:pb-16">
          <div className="max-w-md rounded-[28px] border border-[#DCE5F0] bg-white/96 p-7 shadow-2xl backdrop-blur-md">
            {view === 'driver' ? (
              <>
                <div className="text-[11px] font-extrabold tracking-wider text-emerald-700 uppercase">
                  Monedero Conductor 100% SPEI
                </div>
                <h1 className="font-display mt-2 text-3xl leading-[1.05] font-bold text-[#0F172A] sm:text-4xl">
                  Recibe el 100% de cada viaje al instante.
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  Sin retenciones semanales ni comisiones bancarias: cada cobro CoDi® se acredita directo en tu cuenta.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => switchView('passenger')}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#0F172A] px-5 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-slate-800"
                  >
                    ← Volver a vista Pasajero
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="text-[11px] font-extrabold tracking-wider text-[#0284C7] uppercase">
                  Viaje con liquidación inmediata
                </div>
                <h1 className="font-display mt-2 text-3xl leading-[1.05] font-bold text-[#0F172A] sm:text-4xl">
                  Paga tu viaje con CoDi®, sin efectivo ni comisiones.
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  El pasajero escanea en el celular al llegar y el conductor recibe el 100% neto en su
                  cuenta SPEI al instante.
                </p>

                <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0F172A]">
                      ● {activeRoute?.origin || 'Roma Norte'}
                    </span>
                    <span className="text-slate-400">Origen</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0F172A]">
                      ■ {activeRoute?.destination || 'AICM Terminal 1'}
                    </span>
                    <strong className="font-mono text-[#0284C7]">
                      ${baseFare.toFixed(2)} MXN
                      {demoMode && (
                        <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          Demo $0.01
                        </span>
                      )}
                    </strong>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleRequestRide}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#0284C7] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0369A1] disabled:opacity-60"
                  >
                    <Navigation className="h-4 w-4" />
                    {currentRide ? 'Generar nuevo viaje' : 'Generar cobro CoDi® del viaje →'}
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="mt-6 inline-flex items-center gap-2.5 rounded-2xl bg-[#0F172A] px-4 py-2.5 text-xs text-white shadow-xl lg:absolute lg:right-10 lg:bottom-10 lg:mt-0">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="font-semibold text-sky-300">UNIDADES ACTIVAS:</span>
            <span>Nissan Versa Gris · Placa R82-BKM · ★ 4.9</span>
          </div>
        </div>
      </section>

      {/* Scroll Stage: Interactive Passenger Phone + Driver Wallet */}
      <main id="pasajero-stage" className="mx-auto max-w-7xl px-5 py-12 sm:px-10">
        {view === 'passenger' ? (
          <RevealSection>
            <div className="grid items-start gap-10 lg:grid-cols-12">
              {/* Passenger Smartphone Mockup */}
              <div className="flex justify-center lg:col-span-5">
                <div className="w-full max-w-[375px] overflow-hidden rounded-[42px] border-[8px] border-[#0F172A] bg-white shadow-2xl">
                  <div className="flex items-center justify-between bg-[#0F172A] px-6 py-2 text-[10px] font-semibold text-white">
                    <span>9:41</span>
                    <div className="h-3.5 w-20 rounded-full bg-slate-800" />
                    <span>5G · CoDi®</span>
                  </div>

                  {/* Mini Animated Route inside Phone */}
                  <div className="relative border-b border-slate-200 bg-[#EFF6FB]">
                    <svg viewBox="0 0 320 140" className="h-36 w-full">
                      <rect x="0" y="0" width="320" height="140" fill="#EFF6FB" />
                      <path
                        d="M0 35 H320 M0 75 H320 M0 110 H320 M55 0 V140 M125 0 V140 M200 0 V140 M270 0 V140"
                        stroke="#FFFFFF"
                        strokeWidth="3"
                      />
                      <path
                        d="M42 108 Q 145 20 272 44"
                        fill="none"
                        stroke="#0284C7"
                        strokeWidth="4"
                        strokeLinecap="round"
                        className="route-flow-dash"
                      />
                      <circle cx="42" cy="108" r="7" fill="#0F172A" />
                      <circle cx="272" cy="44" r="7" fill="#10B981" />
                      <g transform={`translate(${carX - 12}, ${carY - 10})`}>
                        <rect width="24" height="16" rx="6" fill="#0F172A" />
                        <rect x="5" y="3" width="14" height="5" rx="2" fill="#38BDF8" />
                      </g>
                    </svg>
                    {currentRide && (
                      <div className="absolute top-2.5 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#0F172A] shadow-xs">
                        {currentRide.status === 'in_ride'
                          ? `En camino · ${Math.round(rideProgress)}%`
                          : currentRide.status === 'paying'
                            ? 'Llegaste a tu destino'
                            : 'Viaje liquidado ✓'}
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    {!currentRide ? (
                      <div className="space-y-4">
                        <div>
                          <label className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                            1. Selecciona tu ruta
                          </label>
                          <select
                            value={selectedRouteId}
                            onChange={(e) => setSelectedRouteId(e.target.value)}
                            className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold"
                          >
                            {routes.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.origin} → {r.destination} ({r.distanceKm} km)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                            2. Elige vehículo
                          </label>
                          <div className="mt-1.5 grid grid-cols-3 gap-2">
                            {(['express', 'comfort', 'xl'] as RideCategory[]).map((cat) => {
                              const price = activeRoute ? activeRoute.basePrices[cat] : 135;
                              const catLabel = cat === 'express' ? 'Express' : cat === 'comfort' ? 'Confort' : 'XL';
                              const active = category === cat;
                              return (
                                <button
                                  key={cat}
                                  type="button"
                                  onClick={() => setCategory(cat)}
                                  className={`cursor-pointer rounded-2xl border p-2.5 text-center transition ${
                                    active
                                      ? 'border-[#0284C7] bg-[#0284C7] text-white'
                                      : 'border-slate-200 bg-slate-50 text-[#0F172A]'
                                  }`}
                                >
                                  <div className="text-[11px] font-bold">{catLabel}</div>
                                  <div className="mt-0.5 font-mono text-xs font-extrabold">${price}</div>
                                  {demoMode && (
                                    <div className={`mt-0.5 text-[9px] font-semibold ${active ? 'text-sky-100' : 'text-amber-700'}`}>
                                      Demo $0.01
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                            3. Método CoDi® ($0 comisión)
                          </label>
                          <div className="mt-1.5 grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setPayMethod('qr')}
                              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold ${
                                payMethod === 'qr'
                                  ? 'border-[#0284C7] bg-sky-50 text-[#0369A1]'
                                  : 'border-slate-200 bg-white text-slate-600'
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
                                  ? 'border-[#0284C7] bg-sky-50 text-[#0369A1]'
                                  : 'border-slate-200 bg-white text-slate-600'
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
                          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#0F172A] py-3.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
                        >
                          <Navigation className="h-4 w-4 text-sky-400" />
                          Pedir ViajeYa · {demoMode ? '$0.01 Demo' : `$${baseFare} MXN`}
                        </button>
                      </div>
                    ) : currentRide.status === 'in_ride' ? (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                          <div>
                            <div className="text-xs font-bold">
                              {currentRide.driverName} · {currentRide.driverRating}★
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {currentRide.carLabel} · Placas {currentRide.plate}
                            </div>
                          </div>
                          <span className="rounded-lg bg-[#0F172A] px-2 py-1 font-mono text-[11px] font-bold text-sky-300">
                            {currentRide.code}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
                          <span className="font-medium leading-tight text-[#0F172A]">
                            {currentRide.destination}
                          </span>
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
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs"
                          />
                        )}

                        <div>
                          <span className="text-[11px] font-semibold text-slate-500">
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
                                    ? 'border-[#0284C7] bg-[#0284C7] text-white'
                                    : 'border-slate-200 bg-white text-slate-600'
                                }`}
                              >
                                {tip === 0 ? 'Sin extra' : `+$${tip}`}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] text-[#0F172A]">
                          <div className="flex justify-between">
                            <span>Tarifa + propina</span>
                            <strong>{fmt(currentRide.baseFareMxn + tipMxn)} MXN</strong>
                          </div>
                          <div className="flex justify-between text-[#0369A1]">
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
                          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#0284C7] py-3.5 text-xs font-bold text-white hover:bg-[#0369A1] disabled:opacity-60"
                        >
                          <Zap className="h-4 w-4" />
                          {rideProgress >= 100 && payMethod === 'push' && phoneNumber.replace(/\D/g, '').length < 10
                            ? '100% · Ingresa celular y cobrar CoDi®'
                            : 'Llegar ahora y cobrar con CoDi®'}
                        </button>
                      </div>
                    ) : currentRide.status === 'paying' ? (
                      <div className="space-y-4 text-center">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold">Total del viaje</span>
                          <span className="rounded-full bg-sky-100 px-3 py-0.5 font-mono font-bold text-[#0369A1]">
                            {fmt(currentRide.chargedAmountMxn)} MXN
                          </span>
                        </div>

                        {currentRide.paymentMethod === 'qr' && currentRide.qrDataUrl ? (
                          <div>
                            <div className="inline-block rounded-2xl border-2 border-[#0F172A] bg-white p-2.5">
                              <img src={currentRide.qrDataUrl} alt="QR CoDi ViajeYa" className="h-44 w-44" />
                            </div>
                            <p className="mt-2 text-xs font-semibold">
                              Escanea desde tu app bancaria con CoDi®
                            </p>
                          </div>
                        ) : (
                          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                            <Smartphone className="mx-auto h-8 w-8 text-[#0284C7]" />
                            <p className="mt-2 text-xs font-bold">
                              CoDi® Push enviado al {currentRide.phoneMasked}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-500">
                              Aprueba el cobro en tu notificación bancaria.
                            </p>
                          </div>
                        )}

                        <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#0284C7]">
                          <RefreshCw className="h-3 w-3 animate-spin" />
                          Esperando confirmación vía pey...
                        </div>

                        <button
                          type="button"
                          disabled={loading}
                          onClick={handleSimulatePay}
                          className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold hover:bg-slate-100"
                        >
                          Simular pago aprobado (vista rápida)
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="h-7 w-7" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold">¡Viaje pagado con CoDi®!</h3>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Confirmado (
                            {currentRide.paidVia === 'simulation'
                              ? 'demo rápida'
                              : currentRide.paidVia === 'polling'
                                ? 'Banxico CoDi®'
                                : 'Webhook pey'}
                            ) · Comisión:{' '}
                            <strong className="text-emerald-700">$0.00 MXN</strong>
                          </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                          <p className="text-[11px] font-semibold text-slate-500">
                            Califica a {currentRide.driverName}
                          </p>
                          <div className="mt-1.5 flex justify-center gap-1.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <button
                                key={s}
                                type="button"
                                aria-label={`Calificar viaje con ${s} estrellas`}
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
                              `Recibo ViajeYa (${currentRide.origin} → ${currentRide.destination}): ${fmt(currentRide.totalFareMxn)} MXN pagados con CoDi® ($0 comisión)${currentRide.isDemo ? ' [Modo Demo $0.01 MXN]' : ''} · Folio ${currentRide.code}`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-xs font-bold text-emerald-900"
                          >
                            WhatsApp
                          </a>
                          <button
                            type="button"
                            onClick={() => setShowReceiptModal(true)}
                            className="cursor-pointer rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold"
                          >
                            Imprimir recibo
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => switchView('driver')}
                            className="cursor-pointer rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold"
                          >
                            Ver en Conductor
                          </button>
                          <button
                            type="button"
                            onClick={() => setCurrentRide(null)}
                            className="cursor-pointer rounded-xl bg-[#0284C7] py-2.5 text-xs font-bold text-white"
                          >
                            Nuevo viaje
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right 7 Cols: Driver Wallet Snapshot + Fare Comparison */}
              <div className="space-y-6 lg:col-span-7">
                <div className="rounded-3xl border border-[#DCE5F0] bg-white p-7 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-extrabold tracking-wider text-emerald-700 uppercase">
                        Billetera del conductor
                      </span>
                      <h2 className="font-display mt-1 text-3xl font-bold">
                        100% acreditado en tu CLABE
                      </h2>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
                      ● SPEI Instantáneo
                    </span>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                      <div className="text-xs text-slate-500">Ingresos de hoy</div>
                      <div className="mt-1 text-3xl font-extrabold">
                        {fmt(driver?.earningsTodayMxn ?? 1840)}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                      <div className="text-xs text-emerald-800">Comisiones ahorradas</div>
                      <div className="mt-1 text-3xl font-extrabold text-emerald-700">
                        +{fmt(driver?.commissionSavedMxn ?? 460)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-[#DCE5F0] bg-white p-7 shadow-sm">
                  <span className="text-[11px] font-bold tracking-wider text-[#0284C7] uppercase">
                    Comparativa por viaje
                  </span>
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <div>
                        <p className="font-bold">Pagando con CoDi® vía pey</p>
                        <p className="text-slate-600">Acreditación directa sin tarjeta</p>
                      </div>
                      <div className="text-right font-mono">
                        <span className="block text-base font-extrabold text-emerald-700">
                          $0.00 comisión
                        </span>
                        <span className="text-[11px] text-emerald-800">
                          Total: {fmt(baseFare + tipMxn)} MXN{demoMode ? ' · Demo $0.01' : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div>
                        <p className="font-bold">Tarjeta bancaria tradicional</p>
                        <p className="text-slate-500">~3.6% + $3.00 MXN por viaje</p>
                      </div>
                      <div className="text-right font-mono">
                        <span className="block text-base font-bold text-rose-600">
                          -${cardFeeExample.toFixed(2)} MXN
                        </span>
                        <span className="text-[11px] text-slate-500">merma por transacción</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </RevealSection>
        ) : (
          <RevealSection>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Wallet className="h-4 w-4 text-[#0284C7]" />
                    Ganado hoy (100% tuyo)
                  </div>
                  <div className="mt-1.5 text-2xl font-extrabold">{fmt(driver?.earningsTodayMxn ?? 0)}</div>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-2xs">
                  <div className="flex items-center gap-1.5 text-xs text-emerald-800">
                    <ShieldCheck className="h-4 w-4 text-emerald-700" />
                    Comisiones ahorradas
                  </div>
                  <div className="mt-1.5 text-2xl font-extrabold text-emerald-700">
                    {fmt(driver?.commissionSavedMxn ?? 0)}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
                  <div className="text-xs text-slate-500">Viajes cobrados CoDi®</div>
                  <div className="mt-1.5 text-2xl font-extrabold">{driver?.tripsToday ?? 0}</div>
                </div>
                <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-2xs">
                  <div className="text-xs text-slate-500">Calificación</div>
                  <div className="mt-1.5 text-2xl font-extrabold">{driver?.rating ?? 4.9} ★</div>
                </div>
              </div>

              <div className="overflow-hidden rounded-3xl border border-[#DCE5F0] bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE5F0] px-6 py-4">
                  <h2 className="text-sm font-bold">
                    Historial de cobros de {driver?.driverName || 'Carlos Mendoza'}
                  </h2>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                    {(
                      [
                        ['all', 'Todos'],
                        ['live', 'CoDi® en vivo'],
                        ['demo', 'Demo rápida'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setDriverFilter(key)}
                        className={`cursor-pointer rounded-full px-2.5 py-1 transition ${
                          driverFilter === key
                            ? 'bg-[#0F172A] text-white'
                            : 'border border-[#DCE5F0] bg-slate-50 text-slate-600 hover:border-slate-400'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="divide-y divide-slate-100">
                  {rides
                    .filter((r) =>
                      driverFilter === 'all'
                        ? true
                        : driverFilter === 'demo'
                          ? r.paidVia === 'simulation'
                          : r.paidVia !== 'simulation'
                    )
                    .map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold">{r.code}</span>
                          <span className="text-xs font-semibold">
                            {r.origin} → {r.destination}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {r.categoryLabel} · Método CoDi® {r.paymentMethod.toUpperCase()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        {r.status === 'paid' && (
                          <button
                            type="button"
                            onClick={() => void handleTestIdempotency(r.id)}
                            disabled={testingIdempId === r.id}
                            title="Prueba de idempotencia: reenvía el mismo webhook para verificar que no haya doble cobro"
                            className="cursor-pointer rounded-full border border-[#DCE5F0] bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-600 hover:border-slate-400"
                          >
                            {testingIdempId === r.id ? 'Probando...' : `Anti-duplicado (${r.idempotencyBlocked ?? 0})`}
                          </button>
                        )}
                        <span className="font-mono text-sm font-bold">{fmt(r.totalFareMxn)} MXN</span>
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
          </RevealSection>
        )}
        <RevealSection delayMs={140}>
          <ProjectStorySection
            githubRepoUrl={GITHUB_REPO_URL}
            onOpenCodeModal={() => setLegalModal('code')}
          />
        </RevealSection>
      </main>

      <footer className="border-t border-[#DCE5F0] bg-white py-7">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-slate-500 sm:px-10">
          <div className="space-y-1">
            <p className="font-medium text-[#0F172A]">
              Proyecto desarrollado para el <strong>Hackatón México 2026</strong> · Creado por{' '}
              <strong>Kelpie Alcalá</strong>.
            </p>
            <p className="text-[11px]">
              <strong>ViajeYa</strong> integra pagos CoDi® mediante el API de pey. No es un producto
              oficial de pey ni de Banco de México. Rutas, conductores y viajes precargados son
              ficticios para demostración.
            </p>
          </div>
          <div className="flex items-center gap-4 font-semibold text-[#0F172A]">
            <button type="button" onClick={() => setLegalModal('privacy')} className="cursor-pointer hover:underline">
              Aviso de Privacidad
            </button>
            <button type="button" onClick={() => setLegalModal('howto')} className="cursor-pointer hover:underline">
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

      {showReceiptModal && currentRide && (
        <ReceiptModal
          onClose={() => setShowReceiptModal(false)}
          accentColor="#0284C7"
          badgeText="VIAJE PAGADO CODI® · $0.00 COMISIÓN"
          title="Recibo de ViajeYa"
          subtitle={`${currentRide.origin} → ${currentRide.destination}`}
          folio={currentRide.code}
          rows={[
            { label: 'Conductor', value: currentRide.driverName, bold: true },
            { label: 'Vehículo', value: `${currentRide.carLabel} · ${currentRide.plate}` },
            { label: 'Categoría', value: currentRide.categoryLabel },
            { label: 'Tarifa base', value: `${fmt(currentRide.baseFareMxn)} MXN` },
            { label: 'Propina', value: `${fmt(currentRide.tipMxn)} MXN` },
            { label: 'Comisión bancaria', value: '$0.00 MXN' },
          ]}
          totalLabel="Total del viaje con CoDi®"
          totalValue={`${fmt(currentRide.totalFareMxn)} MXN`}
          demoNote={
            currentRide.isDemo
              ? 'Modo Demo Jurado: cobro real enviado a Banxico CoDi® por $0.01 MXN'
              : undefined
          }
        />
      )}
    </div>
  );
}
