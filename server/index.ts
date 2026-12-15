import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import type { RideCategory } from '../shared/types.js';
import { PeyClient } from './peyClient.js';
import {
  ROUTE_PRESETS,
  createRide,
  findRideByPeyRef,
  getDriverSummary,
  getRideById,
  listRides,
  markRidePaid,
  markWebhookProcessed,
  recordRideIdempotency,
} from './store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3010);

const pey = new PeyClient({
  apiKey: process.env.PEY_API_KEY,
  webhookSecret: process.env.PEY_WEBHOOK_SECRET,
  bankAccountId: process.env.PEY_BANK_ACCOUNT_ID,
  baseUrl: process.env.PEY_BASE_URL || 'https://api.pey.mx',
});

const app = express();
app.use(cors());

app.post(
  '/api/webhooks/pey',
  express.raw({ type: 'application/json' }),
  (req, res) => {
    try {
      const rawBody = Buffer.isBuffer(req.body)
        ? req.body.toString('utf8')
        : typeof req.body === 'string'
          ? req.body
          : JSON.stringify(req.body || {});

      const { verified, webhookId, payload } = pey.verifyWebhook(rawBody, req.headers);
      if (!verified) {
        res.status(401).json({ ok: false, error: 'Invalid webhook signature' });
        return;
      }

      if (!markWebhookProcessed(webhookId)) {
        res.json({ ok: true, duplicate: true });
        return;
      }

      const refCandidates = [
        payload.codiQrId,
        payload.transactionId,
        payload.id,
        typeof payload.metadata?.rideId === 'string' ? payload.metadata.rideId : undefined,
      ].filter((v): v is string => Boolean(v));

      let ride = undefined;
      for (const ref of refCandidates) {
        ride = getRideById(ref) || findRideByPeyRef(ref);
        if (ride) break;
      }

      if (ride) {
        markRidePaid(ride, 'webhook');
      }

      res.json({ ok: true, matched: Boolean(ride), rideId: ride?.id ?? null });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Webhook error';
      res.status(400).json({ ok: false, error: message });
    }
  }
);

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    app: 'viajeya',
    peyMode: pey.isProduction ? 'production' : 'sandbox',
    hasWebhookSecret: pey.hasWebhookSecret,
  });
});

app.get('/api/bootstrap', (_req, res) => {
  res.json({
    peyMode: pey.isProduction ? 'production' : 'sandbox',
    routes: ROUTE_PRESETS,
    driver: getDriverSummary(),
    rides: listRides(),
  });
});

app.post('/api/rides', (req, res) => {
  const { routeId, origin, destination, category, paymentMethod, demoMode } = req.body as {
    routeId?: string;
    origin?: string;
    destination?: string;
    category?: RideCategory;
    paymentMethod?: 'qr' | 'push';
    demoMode?: boolean;
  };

  const preset = ROUTE_PRESETS.find((r) => r.id === routeId) || ROUTE_PRESETS[0];
  const cat: RideCategory =
    category === 'comfort' || category === 'xl' ? category : 'express';
  const baseFare = preset.basePrices[cat];

  const ride = createRide({
    origin: origin?.trim() || preset.origin,
    destination: destination?.trim() || preset.destination,
    distanceKm: preset.distanceKm,
    category: cat,
    baseFareMxn: baseFare,
    paymentMethod: paymentMethod === 'push' ? 'push' : 'qr',
    peyMode: pey.isProduction ? 'production' : 'sandbox',
    isDemo: Boolean(demoMode),
  });

  res.json({ ride });
});

app.post('/api/rides/:id/charge', async (req, res) => {
  try {
    const ride = getRideById(req.params.id);
    if (!ride) {
      res.status(404).json({ error: 'Viaje no encontrado' });
      return;
    }

    const { paymentMethod, phoneNumber, tipMxn, demoMode } = req.body as {
      paymentMethod?: 'qr' | 'push';
      phoneNumber?: string;
      tipMxn?: number;
      demoMode?: boolean;
    };

    const method: 'qr' | 'push' = paymentMethod === 'push' ? 'push' : 'qr';
    const cleanTip = Math.max(0, Number(tipMxn || 0));
    const isDemo = typeof demoMode === 'boolean' ? demoMode : ride.isDemo;

    ride.tipMxn = cleanTip;
    ride.totalFareMxn = Number((ride.baseFareMxn + cleanTip).toFixed(2));
    ride.isDemo = isDemo;
    ride.chargedAmountMxn = isDemo ? 0.01 : ride.totalFareMxn;
    ride.paymentMethod = method;
    ride.status = 'paying';

    const concept = `ViajeYa ${ride.code} ${ride.destination}`.slice(0, 40);

    if (method === 'push') {
      const pushRes = await pey.createPushNotification({
        amount: ride.chargedAmountMxn,
        phoneNumber: String(phoneNumber || ''),
        concept,
        numRef: ride.code,
        metadata: { rideId: ride.id, code: ride.code, app: 'viajeya' },
      });
      const digits = String(phoneNumber || '').replace(/\D/g, '').slice(-10);
      ride.peyMode = pushRes.mode;
      ride.peyReferenceId = pushRes.transactionId;
      ride.phoneMasked = `••••••${digits.slice(-4)}`;
      ride.qrDataUrl = undefined;
    } else {
      const qrRes = await pey.createQrCharge({
        amount: ride.chargedAmountMxn,
        concept,
        numRef: ride.code,
        metadata: { rideId: ride.id, code: ride.code, app: 'viajeya' },
      });
      ride.peyMode = qrRes.mode;
      ride.peyReferenceId = qrRes.id;
      ride.qrDataUrl = qrRes.qrDataUrl;
      ride.qrString = qrRes.qrString;
    }

    res.json({ ride, driver: getDriverSummary() });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Error generando cobro CoDi' });
  }
});

app.get('/api/rides/:id', async (req, res) => {
  const ride = getRideById(req.params.id);
  if (!ride) {
    res.status(404).json({ error: 'Viaje no encontrado' });
    return;
  }

  if (ride.status === 'paying' && pey.isProduction && ride.peyReferenceId) {
    try {
      const chk =
        ride.paymentMethod === 'qr'
          ? await pey.checkQrTransactionStatus(ride.peyReferenceId)
          : await pey.checkPushTransactionStatus(ride.peyReferenceId);
      if (chk.paid) {
        markRidePaid(ride, 'polling');
      }
    } catch {
      // ignore
    }
  }

  res.json({ ride, driver: getDriverSummary(), rides: listRides() });
});

app.post('/api/rides/:id/simulate-pay', (req, res) => {
  const ride = getRideById(req.params.id);
  if (!ride) {
    res.status(404).json({ error: 'Viaje no encontrado' });
    return;
  }
  markRidePaid(ride, 'simulation');
  res.json({ ride, driver: getDriverSummary(), rides: listRides() });
});

app.post('/api/rides/:id/rate', (req, res) => {
  const ride = getRideById(req.params.id);
  if (!ride) {
    res.status(404).json({ error: 'Viaje no encontrado' });
    return;
  }
  const { rating } = req.body as { rating?: number };
  ride.rating = Math.min(5, Math.max(1, Math.round(Number(rating || 5))));
  res.json({ ride });
});

app.post('/api/rides/:id/test-idempotency', (req, res) => {
  const ride = recordRideIdempotency(req.params.id);
  if (!ride) {
    res.status(404).json({ error: 'Viaje no encontrado' });
    return;
  }
  res.json({ ok: true, ride, rides: listRides() });
});

const distDir = path.resolve(__dirname, '../../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(
    `ViajeYa server listening on http://localhost:${PORT} (pey=${pey.isProduction ? 'production' : 'sandbox'})`
  );
});
