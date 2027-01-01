# Integración de Currícula Giantucchi Creators en DocentOS

Esta guía documenta la carga idempotente de las 2 rutas oficiales de **Giantucchi Creators** (TikTok LIVE Backstage ID `141902`) y el contrato HTTP de matrícula automática vía `POST /api/integrations/enrollments`.

> **Cumplimiento TikTok LIVE Backstage:** El programa es **100% gratuito** (0% comisión ni retención al creador; TikTok paga directo al creador según sus términos vigentes), exige mayoría de edad (+18), tolerancia cero a bots, 2FA obligatorio sin compartir contraseñas, y no realiza promesas de sueldo fijo ni ingresos garantizados.

---

## 1. Catálogo de Rutas Oficiales (`data/creators-courses.json`)

| `courseId` | Título | Módulos | Lecciones | Recursos | Quizzes |
| --- | --- | ---: | ---: | ---: | ---: |
| `course-creators-media-live` | Giantucchi Creators: Ruta Media & LIVE (Fundamentos TikTok LIVE) | 4 | 12 | 8 | 4 (3 preg. c/u) |
| `course-creators-tech-builders` | Giantucchi Creators: Ruta Tech & Builders (OBS, LIVE Studio y Producción) | 3 | 9 | 6 | 3 (3 preg. c/u) |

- Ambos cursos se crean con `price: 0`, `currency: "USD"`, `published: true`, `isDemo: false`, `sequentialUnlock: true` y `openToAllRegistered: false` (requieren matrícula explícita por `CourseEnrollment`).
- Las lecciones y guías usan `source: "EXTERNAL_URL"` con URLs placeholder bajo `https://creators.giantucchi.com/...`. Cuando los videos definitivos (Google Drive o YouTube) estén listos, actualiza `embedUrl` / `privateUrl` / `source` en `data/creators-courses.json` y vuelve a ejecutar `npm run seed:creators`.

---

## 2. Seed Idempotente para Producción

> **Importante:** No se usa `prisma/seed.ts` (reservado para entornos demo y bloqueado en producción).

Validar catálogo sin conectar a PostgreSQL:

```bash
npx tsx scripts/seed-creators-courses.ts --dry-run
```

Aplicar / actualizar cursos de forma idempotente en base de datos:

```bash
npm run seed:creators
```

---

## 3. Matrícula Automática (`POST /api/integrations/enrollments`)

El endpoint está protegido mediante `Authorization: Bearer <INTEGRATION_API_TOKEN>` (comparación en tiempo constante). Si `INTEGRATION_API_TOKEN` no está configurado en el servidor, responde `404`.

### Reglas de `payment` en `server/integrationEnrollment.ts`

- `provider: "creators_cn"` exige **`amount: 0`** y registra `CourseEnrollment.source = "IMPORT"` para no inflar reportes de pagos/ingresos.
- `provider: "culqi"` o `"transferencia"` continúan exigiendo **`amount > 0`** y registran `CourseEnrollment.source = "PAYMENT"` (100% retrocompatible).
- `orderId` es la clave de idempotencia (`Payment.idempotencyKey = "ext:<orderId>"`). Reintentos con el mismo `orderId`, `courseId` y `student.email` devuelven la misma matrícula sin duplicar registros.

### Payload Exacto para Giantucchi Creators

```http
POST /api/integrations/enrollments HTTP/1.1
Host: academia.giantucchi.com
Authorization: Bearer <INTEGRATION_API_TOKEN>
Content-Type: application/json
```

```json
{
  "orderId": "creators-cn-2026-000123",
  "courseId": "course-creators-media-live",
  "student": {
    "name": "Nombre del Creador",
    "email": "creador@ejemplo.com",
    "phone": "+51999999999"
  },
  "payment": {
    "amount": 0,
    "currency": "USD",
    "provider": "creators_cn",
    "reference": "backstage-141902-onboarding"
  }
}
```

Valores válidos de `courseId` para Giantucchi Creators:
- `course-creators-media-live`
- `course-creators-tech-builders`

### Ejemplo con `curl`

```bash
curl -sS -X POST "https://academia.giantucchi.com/api/integrations/enrollments" \
  -H "Authorization: Bearer ${INTEGRATION_API_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "creators-cn-2026-000123",
    "courseId": "course-creators-tech-builders",
    "student": {
      "name": "Nombre del Creador",
      "email": "creador@ejemplo.com"
    },
    "payment": {
      "amount": 0,
      "currency": "USD",
      "provider": "creators_cn",
      "reference": "backstage-141902-onboarding"
    }
  }'
```

### Respuesta Esperada (`200 OK`)

```json
{
  "success": true,
  "userId": "uuid-del-usuario",
  "enrollmentId": "enr_...",
  "paymentId": "uuid-del-registro-idempotente",
  "newAccount": true,
  "accountActive": true,
  "activationUrl": "https://academia.giantucchi.com/?resetToken=...",
  "activationExpiresAt": "2026-12-22T18:00:00.000Z",
  "activationPending": false,
  "loginUrl": "https://academia.giantucchi.com",
  "courseTitle": "Giantucchi Creators: Ruta Media & LIVE (Fundamentos TikTok LIVE)"
}
```

- Si la cuenta ya existía y tenía contraseña, `activationUrl` será `null` y el creador ingresa con sus credenciales habituales.
- Si es una cuenta nueva sin contraseña, se entrega `activationUrl` de un solo uso para que el creador defina su propia contraseña.
