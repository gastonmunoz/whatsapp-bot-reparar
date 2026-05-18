# ReparAR — handyman virtual de WhatsApp

> Mandá foto del desperfecto y te digo si lo arreglás solo o necesitás un profesional.

**Oficio del bot:** handyman virtual. Diagnostica desperfectos del hogar (plomería, electricidad básica, humedad, carpintería, cerrajería) a partir de una foto, clasifica el riesgo con un semáforo 🟢🟡🔴 y dice si es un arreglo DIY o trabajo de profesional. También estima el precio justo de mano de obra en AMBA.

MVP autogenerado el 2026-05-18.

## Conversación de ejemplo

```
Usuario: "hola, se me está manchando el techo del baño, mirá"
Usuario: [foto de mancha amarronada en el cielorraso]
Bot: "Uf, esa mancha marrón con borde definido es filtración de
     agua, casi seguro del baño o cocina de arriba. Riesgo: 🟡
     AMARILLO. No es urgente hoy, pero no lo dejes: la humedad
     se come el revoque. ¿La mancha está húmeda al tacto o seca?"

Usuario: "seca, pero apareció después de un día de lluvia"
Bot: "Entonces apuntá al techo, no a un caño. Esto NO es DIY,
     pero podés diagnosticarlo vos antes de llamar. Un sellado
     localizado va $40.000-$70.000 de mano de obra. Si te
     cotizan rehacer todo el techo, pedí segunda opinión."
```

## Stack

- **NestJS 11** + TypeScript strict (arquitectura por capas: Controller → Service → Client)
- **Claude API** (`@anthropic-ai/sdk`): Haiku para clasificar intents y describir imágenes, Sonnet para la respuesta final
- **Kapso** como pasarela de WhatsApp (webhook entrada/salida)
- **State in-memory** (`Map<phone, ConversationState>`) — sin base de datos
- Deploy serverless en **Vercel**

## Intents (MVP)

| Intent | Qué hace |
|---|---|
| `diagnose_repair` | Diagnóstico del desperfecto + semáforo de riesgo 🟢🟡🔴 |
| `diy_steps` | Pasos para arreglarlo uno mismo + materiales de ferretería |
| `fair_price` | Rango de precio justo de mano de obra en AMBA 2026 |
| `general` | Saludo / preguntas de seguimiento |

Procesa **texto + imagen** (visión). Audio queda para v2. Sin proactividad (sin cron jobs).

## Setup local

```bash
npm install
cp .env.example .env      # completá las claves
npm run start:dev
```

Servidor en `http://localhost:3000`.

## Probar con curl (sin Kapso)

El endpoint `POST /api/test` corre el pipeline completo y devuelve la respuesta del bot en el JSON, sin tocar WhatsApp:

```bash
curl -X POST http://localhost:3000/api/test \
  -H "Content-Type: application/json" \
  -d '{"phone":"+5491150000000","message":"hola, se me tapó la pileta de la cocina, qué hago?"}'
```

Respuesta:

```json
{
  "ok": true,
  "bot_response": "...",
  "intent_detected": "diagnose_repair",
  "latency_ms": 842
}
```

Health check: `GET /` devuelve `{ "ok": true, "bot": "ReparAR", ... }`.

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/` | Health check |
| `POST` | `/api/webhook` | Entrada de Kapso (requiere HMAC válido) |
| `POST` | `/api/test` | Simulador sin Kapso (MVP-only) |

## Conectar a Kapso

1. Creá un número/canal de WhatsApp en Kapso.
2. Configurá el webhook entrante apuntando a `https://<tu-deploy>/api/webhook`.
3. Definí el webhook secret de Kapso y guardalo en `KAPSO_WEBHOOK_SECRET`. El bot verifica la firma `x-kapso-signature` (HMAC-SHA256 sobre el body crudo).
4. El bot responde llamando a la API de Kapso con `KAPSO_API_KEY`.

> El parser de payload (`src/webhook/dto/kapso-payload.dto.ts`) asume una forma de webhook estándar. Ajustá `normalizeKapsoPayload` a la forma exacta que envíe tu canal de Kapso.

## Variables de entorno (Vercel)

| Variable | Requerida | Uso |
|---|---|---|
| `ANTHROPIC_API_KEY` | sí | Claude API (intents, visión, respuestas) |
| `KAPSO_API_KEY` | sí | Enviar mensajes salientes por WhatsApp |
| `KAPSO_WEBHOOK_SECRET` | sí | Verificar HMAC del webhook entrante |
| `KAPSO_BASE_URL` | no | Default `https://api.kapso.ai` |
| `LLM_MODEL_REASONING` | no | Default `claude-sonnet-4-6` |
| `LLM_MODEL_INTENT` | no | Default `claude-haiku-4-5` |

Sin `ANTHROPIC_API_KEY` el bot sigue respondiendo con mensajes fallback (útil para tests).

## Tests

```bash
npm test
```

Cubre: health endpoint, webhook con HMAC válido (200) e inválido (401), y `/api/test` devolviendo respuesta no vacía.

## Limitaciones del MVP

- **Sin persistencia.** El estado de la conversación vive en memoria (`Map` por número de teléfono) y **se reinicia con cada cold start de Vercel**. Aceptable para un MVP; para producción agregar Supabase.
- Rate limit (30 msg/min por teléfono), deduplicación de mensajes (últimos 100 ids) e idempotencia también son in-memory.
- ReparAR es un asistente de orientación, no reemplaza a un profesional matriculado. Ante riesgo de gas, altura o electricidad de fondo siempre deriva 🔴.
