# ViajeYa

[![CI](https://github.com/KelpieAP/viajeya/actions/workflows/ci.yml/badge.svg)](https://github.com/KelpieAP/viajeya/actions/workflows/ci.yml)

Demo interactiva de **movilidad estilo DiDi / Uber con pago CoDi® integrado** vía **pey** a **$0.00 de comisión bancaria**.

- **Demo en vivo:** https://viajeya.onrender.com
- **Video Demo (YouTube):** https://youtu.be/PYagfoClCuA

<!-- HACKATON-CRITERIA-START -->
## Guía rápida para el Jurado (5 Criterios Oficiales · Hackatón México 2026)

> Cada fila enlaza al segundo exacto del video demo (`1:00`) y al archivo de código en este repositorio:

| Criterio Oficial (Peso) | Segundo en Video | Qué demuestra | Evidencia en Código |
| :--- | :---: | :--- | :--- |
| **1. Uso de CoDi® y API de `pey` (30%)** | [`0:08` Generación QR](https://youtu.be/PYagfoClCuA?t=8) · [`0:22` Escaneo real](https://youtu.be/PYagfoClCuA?t=22) | Generación de QR CoDi® real en producción + escaneo en app bancaria | [server/peyClient.ts](server/peyClient.ts) |
| **2. Impacto y relevancia (25%)** | [`0:00` Problema](https://youtu.be/PYagfoClCuA?t=0) · [`0:32` Ahorro 4.06%](https://youtu.be/PYagfoClCuA?t=32) | Conductores de movilidad urbana reciben el 100% neto del viaje al instante sin efectivo ni comisiones | [README.md](README.md) |
| **3. Experiencia y diseño (15%)** | [`0:08` Flujo UX](https://youtu.be/PYagfoClCuA?t=8) | Flujo pasajero estilo DiDi/Uber con mapa en progreso automático + vista `/conductor` con filtros | [src/App.tsx](src/App.tsx) |
| **4. Ejecución técnica (15%)** | [`0:32` Webhook e Idempotencia](https://youtu.be/PYagfoClCuA?t=32) | Webhook HMAC-SHA256, idempotencia anti-duplicados, monedero SPEI y pruebas automatizadas | [server/index.ts](server/index.ts) · [server/store.ts](server/store.ts) · [Pruebas automatizadas](server/__tests__/api.test.mjs) |
| **5. Originalidad (15%)** | [`0:00` Propuesta](https://youtu.be/PYagfoClCuA?t=0) · [`0:44` Ventajas](https://youtu.be/PYagfoClCuA?t=44) | Lleva CoDi® nativo al checkout de apps de movilidad con liquidación directa al chofer | [src/App.tsx](src/App.tsx) |

## Ventajas clave frente a otras propuestas

- **Demo web en 1 clic (sin descargas ni APKs):** funciona directo en cualquier navegador móvil o de escritorio sin instalar apps.
- **Código 100% abierto y auditable:** frontend + backend completos en GitHub con pruebas automatizadas (`node --test`).
- **Uso multi-endpoint real de `pey`:** `POST /codi/qr` + `POST /codi/pn` (Push) + Standard Webhooks HMAC-SHA256.
- **Cobros reales a `$0.01 MXN`:** modo jurado activo en producción para validar con cualquier app bancaria de México.
<!-- HACKATON-CRITERIA-END -->

<!-- HACKATON-COMPARISON-START -->
## Comparativa directa vs. alternativas actuales en México

| Dimensión | **ViajeYa (CoDi® + pey)** | Tarjeta en app de movilidad | Efectivo en ruta |
| :--- | :--- | :--- | :--- |
| **Ingreso neto al conductor** | **`100% neto` al instante en monedero SPEI** | Descuento de comisión de procesamiento | 100%, pero requiere traer cambio |
| **Comisión de cobro digital** | **`$0.00 MXN` (0%)** | Comisión bancaria / pasarela por viaje | `$0.00` (sin trazabilidad ni seguridad) |
| **Experiencia de pago** | **QR/Push CoDi® en navegador** sin instalar nada | Requiere registrar tarjeta en la app | Riesgo de asaltos y falta de cambio |
| **Control del chofer** | **Vista `/conductor` en vivo** con filtros y SPEI | Liquidación diferida por corte semanal | Registro manual |

## Evidencia técnica verificada en producción

- **Cobro real a `$0.01 MXN`:** validado en entorno productivo de `pey` con avance automático del trayecto y escaneo real en app bancaria.
- **Seguridad e idempotencia:** webhook `standardwebhooks` HMAC-SHA256 verificado + protección anti-duplicados para no acreditar dos veces el mismo viaje.
- **Calidad comprobable:** pruebas unitarias automatizadas (`node --test server/__tests__/api.test.mjs`) y demo web en vivo con `0` errores de consola.
<!-- HACKATON-COMPARISON-END -->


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
