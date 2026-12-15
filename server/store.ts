import crypto from 'node:crypto';
import type { DriverSummary, RideCategory, RideRecord, RoutePreset } from '../shared/types.js';

export const ROUTE_PRESETS: RoutePreset[] = [
  {
    id: 'roma-aicm',
    origin: 'Roma Norte · Plaza Río de Janeiro',
    destination: 'Aeropuerto AICM · Terminal 1',
    distanceKm: 12.4,
    durationMin: 26,
    basePrices: { express: 115, comfort: 155, xl: 210 },
  },
  {
    id: 'polanco-santafe',
    origin: 'Polanco · Antara Fashion Hall',
    destination: 'Santa Fe · Centro Corporativo',
    distanceKm: 14.8,
    durationMin: 31,
    basePrices: { express: 130, comfort: 175, xl: 240 },
  },
  {
    id: 'coyoacan-reforma',
    origin: 'Coyoacán · Jardín Centenario',
    destination: 'Paseo de la Reforma · Ángel',
    distanceKm: 10.6,
    durationMin: 22,
    basePrices: { express: 95, comfort: 135, xl: 185 },
  },
];

const CATEGORY_LABELS: Record<RideCategory, string> = {
  express: 'ViajeYa Express',
  comfort: 'ViajeYa Confort',
  xl: 'ViajeYa XL',
};

const now = Date.now();

const rides: RideRecord[] = [
  {
    id: 'ride_seed_01',
    code: 'VJ-8412',
    origin: 'Coyoacán · Jardín Centenario',
    destination: 'Paseo de la Reforma · Ángel',
    distanceKm: 10.6,
    category: 'comfort',
    categoryLabel: 'ViajeYa Confort',
    driverName: 'Carlos Mendoza',
    driverRating: 4.9,
    carLabel: 'Nissan Versa Gris',
    plate: 'R82-BKM',
    baseFareMxn: 135,
    tipMxn: 15,
    totalFareMxn: 150,
    chargedAmountMxn: 150,
    status: 'paid',
    paymentMethod: 'push',
    peyMode: 'production',
    peyReferenceId: 'pn_seed_viaje01',
    paidVia: 'webhook',
    isDemo: false,
    rating: 5,
    createdAt: now - 90 * 60_000,
    paidAt: now - 68 * 60_000,
  },
  {
    id: 'ride_seed_02',
    code: 'VJ-7920',
    origin: 'Polanco · Antara Fashion Hall',
    destination: 'Condesa · Parque México',
    distanceKm: 5.2,
    category: 'express',
    categoryLabel: 'ViajeYa Express',
    driverName: 'Carlos Mendoza',
    driverRating: 4.9,
    carLabel: 'Nissan Versa Gris',
    plate: 'R82-BKM',
    baseFareMxn: 85,
    tipMxn: 0,
    totalFareMxn: 85,
    chargedAmountMxn: 85,
    status: 'paid',
    paymentMethod: 'qr',
    peyMode: 'production',
    peyReferenceId: 'qr_seed_viaje02',
    paidVia: 'webhook',
    isDemo: false,
    rating: 5,
    createdAt: now - 45 * 60_000,
    paidAt: now - 32 * 60_000,
  },
];

const processedWebhooks = new Set<string>();

export function createRide(opts: {
  origin: string;
  destination: string;
  distanceKm: number;
  category: RideCategory;
  baseFareMxn: number;
  paymentMethod: 'qr' | 'push';
  peyMode?: 'production' | 'sandbox';
  isDemo: boolean;
}): RideRecord {
  const code = `VJ-${Math.floor(1000 + Math.random() * 9000)}`;
  const ride: RideRecord = {
    id: `ride_${crypto.randomBytes(4).toString('hex')}`,
    code,
    origin: opts.origin,
    destination: opts.destination,
    distanceKm: opts.distanceKm,
    category: opts.category,
    categoryLabel: CATEGORY_LABELS[opts.category],
    driverName: 'Carlos Mendoza',
    driverRating: 4.9,
    carLabel: 'Nissan Versa Gris',
    plate: 'R82-BKM',
    baseFareMxn: opts.baseFareMxn,
    tipMxn: 0,
    totalFareMxn: opts.baseFareMxn,
    chargedAmountMxn: opts.isDemo ? 0.01 : opts.baseFareMxn,
    status: 'in_ride',
    paymentMethod: opts.paymentMethod,
    peyMode: opts.peyMode ?? 'sandbox',
    isDemo: opts.isDemo,
    createdAt: Date.now(),
  };
  rides.unshift(ride);
  return ride;
}

export function listRides(): RideRecord[] {
  return [...rides].sort((a, b) => b.createdAt - a.createdAt);
}

export function getRideById(id: string): RideRecord | undefined {
  return rides.find((r) => r.id === id || r.code === id);
}

export function findRideByPeyRef(refId: string): RideRecord | undefined {
  if (!refId) return undefined;
  return rides.find((r) => r.peyReferenceId === refId);
}

export function markRidePaid(
  ride: RideRecord,
  via: 'webhook' | 'polling' | 'simulation'
): RideRecord {
  if (ride.status === 'paid') return ride;
  ride.status = 'paid';
  ride.paidVia = via;
  ride.paidAt = Date.now();
  return ride;
}

export function markWebhookProcessed(webhookId: string): boolean {
  if (processedWebhooks.has(webhookId)) return false;
  processedWebhooks.add(webhookId);
  return true;
}

export function recordRideIdempotency(rideId: string): RideRecord | undefined {
  const ride = getRideById(rideId);
  if (!ride) return undefined;
  ride.idempotencyBlocked = (ride.idempotencyBlocked || 0) + 1;
  return ride;
}

export function getDriverSummary(): DriverSummary {
  const paidRides = rides.filter((r) => r.status === 'paid');
  const earningsTodayMxn = Number(
    paidRides.reduce((acc, r) => acc + r.totalFareMxn, 0).toFixed(2)
  );
  // Typical card processing + platform fee impact (~3.6% + $3 MXN per transaction)
  const commissionSavedMxn = Number(
    paidRides.reduce((acc, r) => acc + r.totalFareMxn * 0.036 + 3, 0).toFixed(2)
  );

  return {
    driverName: 'Carlos Mendoza',
    carLabel: 'Nissan Versa Gris · R82-BKM',
    rating: 4.9,
    tripsToday: paidRides.length,
    earningsTodayMxn,
    commissionSavedMxn,
  };
}
