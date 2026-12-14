# ViajeYa

Demo interactiva de **movilidad estilo DiDi / Uber con pago CoDi® integrado** vía **pey** a **$0.00 de comisión bancaria**.

- **Demo en vivo:** https://viajeya.onrender.com
- **Video Demo (YouTube):** https://youtu.be/XxqDrvcPOpo

> **Por qué nace:** En aplicaciones de movilidad, las comisiones de tarjeta (3.6% + \$3.00 MXN) reducen el margen de cada viaje y el efectivo genera problemas de cambio y seguridad. ViajeYa integra CoDi® Push y QR directo al finalizar el viaje para que el conductor reciba el **100% neto** en su cuenta SPEI al instante.

## Para el Jurado (Verificación en 30 segundos)

1. Abre **[viajeya.onrender.com](https://viajeya.onrender.com)**, elige ruta, categoría (`Express`, `Confort`, `XL`) y método CoDi® (`QR` o `Push`).
2. Presiona **Generar cobro CoDi® del viaje →**; el viaje avanza automáticamente hasta el **100%** y dispara el cobro real en **Modo Jurado (\$0.01 MXN)**.
3. Simula o paga el cobro, califica con 5★, imprime el recibo aislado y cambia a **Conductor 100%** (`/conductor`) para probar el botón **Anti-duplicado**.

## Flujo de arquitectura

```mermaid
sequenceDiagram
    participant U as Pasajero (App Móvil)
    participant V as ViajeYa (Backend + Vista Conductor)
    participant P as pey API (CoDi®)

    U->>V: Pide viaje y elige método CoDi® (Push o QR)
    V-->>U: Anima ruta y finaliza recorrido al 100%
    V->>P: POST /codi/pn o /codi/qr
    P-->>U: Notificación Push al celular o QR en pantalla
    U->>P: Aprueba pago ($0 comisión)
    P->>V: Webhook firmado (Standard Webhooks)
    V-->>U: Confirma viaje pagado + calificación 5★ + Recibo
    V-->>V: Acredita saldo íntegro en Vista Conductor (/conductor)
```

## Funcionalidades principales

- **Mockup móvil interactivo + Mapa SVG animado:** Recorrido en vivo con auto-finalización al 100% y cobro automático CoDi®.
- **Cobro integrado con CoDi® (`POST /codi/pn` y `POST /codi/qr`):** Selección de propina opcional, **Modo Jurado \$0.01 MXN**, recibo imprimible y compartir por WhatsApp.
- **Vista Conductor (`/conductor`):** Monedero en tiempo real con viajes liquidados, comisiones ahorradas y prueba **Anti-duplicado** de idempotencia.

## Seguridad y Cumplimiento

- **Cero custodia de fondos:** Liquidación directa cuenta-a-cuenta vía **Banxico CoDi® / SPEI** con `pey`.
- **Idempotencia:** Webhooks verificados con `standardwebhooks` y bloqueo de duplicados.
- **Privacidad (LFPDPPP):** Sin captura de tarjetas ni contraseñas bancarias.

## Stack y Pruebas

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons.
- **Backend:** Node.js, Express 5, `qrcode`, `standardwebhooks`, integración directa con `https://api.pey.mx`.
- **Pruebas:** `node --test server/__tests__/api.test.mjs` + `npm run build`.
