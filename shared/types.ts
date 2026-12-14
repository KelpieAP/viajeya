export type RideCategory = 'express' | 'comfort' | 'xl';
export type RideStatus = 'in_ride' | 'paying' | 'paid';

export interface RoutePreset {
  id: string;
  origin: string;
  destination: string;
  distanceKm: number;
  durationMin: number;
  basePrices: Record<RideCategory, number>;
}

export interface RideRecord {
  id: string;
  code: string;
  origin: string;
  destination: string;
  distanceKm: number;
  category: RideCategory;
  categoryLabel: string;
  driverName: string;
  driverRating: number;
  carLabel: string;
  plate: string;
  baseFareMxn: number;
  tipMxn: number;
  totalFareMxn: number;
  chargedAmountMxn: number;
  status: RideStatus;
  paymentMethod: 'qr' | 'push';
  peyMode: 'production' | 'sandbox';
  peyReferenceId?: string;
  qrDataUrl?: string;
  qrString?: string;
  phoneMasked?: string;
  paidVia?: 'webhook' | 'polling' | 'simulation';
  isDemo: boolean;
  rating?: number;
  idempotencyBlocked?: number;
  createdAt: number;
  paidAt?: number;
}

export interface DriverSummary {
  driverName: string;
  carLabel: string;
  rating: number;
  tripsToday: number;
  earningsTodayMxn: number;
  commissionSavedMxn: number;
}
