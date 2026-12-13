# ViajeYa

Demo interactiva de **movilidad estilo DiDi / Uber con pago CoDi® integrado** vía **pey** a **$0.00 de comisión**.

- **Demo en vivo:** https://viajeya.onrender.com
- **Video Demo (YouTube):** https://youtu.be/XxqDrvcPOpo

> **Por qué nace:** En aplicaciones de movilidad, las comisiones de tarjeta (3.5%–4%) reducen el margen de cada viaje y el efectivo genera problemas de cambio y seguridad. ViajeYa integra CoDi® Push y QR directo al finalizar el viaje para que el conductor reciba el 100% de su tarifa al instante.

## Flujo de arquitectura

```mermaid
sequenceDiagram
    participant U as Pasajero (App Móvil)
    participant V as ViajeYa (Backend + Vista Conductor)
    participant P as pey API (CoDi®)

    U->>V: Pide viaje y elige método CoDi® (Push o QR)
    V-->>U: Anima ruta y finaliza recorrido
    V->>P: POST /codi/pn o /codi/qr
    P-->>U: Notificación Push al celular o QR en pantalla
    U->>P: Aprueba pago ($0 comisión)
    P->>V: Webhook firmado (Standard Webhooks)
    V-->>U: Confirma viaje pagado + calificación 5★
    V-->>V: Acredita saldo íntegro en Vista Conductor
```

## Funcionalidades principales

- **Mockup móvil interactivo + Mapa SVG animado:** Muestra el recorrido en vivo desde el origen hasta el destino con progreso en tiempo real.
- **Cobro integrado con CoDi® (`POST /codi/pn` y `POST /codi/qr`):** Selección de propina opcional y **Modo Demo \$0.01 MXN** para pruebas reales.
- **Vista Conductor (`/conductor`):** Monedero en tiempo real con viajes liquidados, comisiones ahorradas frente a tarjeta y acreditación instantánea vía webhook.

## Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons.
- **Backend:** Node.js, Express 5, `qrcode`, `standardwebhooks`, integración directa con `https://api.pey.mx`.
