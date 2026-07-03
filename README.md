# TorneoHub — Plataforma de torneos online

Plataforma para crear y gestionar torneos (individuales o por equipos, con
eliminación simple, eliminación doble o liga/round robin). Los administradores
cargan usuarios y crean torneos; los propios jugadores reportan resultados
con captura de pantalla (autoaceptados), y pueden impugnarlos si hay
desacuerdo — el administrador resuelve las disputas.

Ver el documento de especificación funcional entregado junto a este proyecto
para el detalle de reglas de negocio.

## Stack

- **Next.js 15** (App Router) + TypeScript + Tailwind CSS 4
- **Drizzle ORM** + **SQLite** (driver `@libsql/client`, sin dependencias
  nativas que compilar — pensado para arrancar rápido en el MVP). El mismo
  driver funciona igual si más adelante mueves la base a
  [Turso](https://turso.tech) (SQLite distribuido/serverless, tiene plan
  gratis) simplemente cambiando `DATABASE_URL`.
- **Auth.js (NextAuth v5)** con Google y Microsoft Entra ID, sesión JWT
- Almacenamiento de capturas en filesystem local (`/public/uploads`),
  con una abstracción en `src/lib/storage.ts` lista para reemplazar por
  Cloudflare R2 / Supabase Storage cuando el proyecto crezca.

## Requisitos

- Node.js 20+
- Credenciales OAuth de Google y de Microsoft Entra ID (ver más abajo)
- Nada de base de datos que instalar: SQLite vive en un archivo local
  (`local.db`), no necesitas levantar ningún servidor.

## Puesta en marcha

```bash
npm install
cp .env.example .env
# completa AUTH_SECRET y las credenciales OAuth en .env
# (DATABASE_URL ya viene lista apuntando a ./local.db)

npm run db:push    # crea las tablas en local.db
npm run db:seed    # datos de ejemplo (un torneo demo con 8 jugadores)

npm run dev
```

Abre http://localhost:3000.

### Credenciales OAuth

**Google** (console.cloud.google.com → APIs & Services → Credentials):
crea un "OAuth client ID" de tipo *Web application* y autoriza el redirect
URI `http://localhost:3000/api/auth/callback/google` (y el equivalente en
producción).

**Microsoft Entra ID** (portal.azure.com → App registrations): registra una
app, genera un *client secret*, y autoriza el redirect URI
`http://localhost:3000/api/auth/callback/microsoft-entra-id`.

### Primer administrador

No hay autorregistro: el primer usuario admin se crea directamente en la
base de datos (o editando `prisma... ` perdón, `src/db/seed.ts`, que ya crea
`admin@torneohub.dev`). Para promover tu propio correo a administrador:

```bash
# abre un cliente SQLite sobre local.db (o usa `npm run db:studio` para una UI)
npx drizzle-kit studio
```

Desde Drizzle Studio (se abre en el navegador) puedes editar directamente
la tabla `user`: cambia el campo `role` a `ADMIN` en tu fila, o inserta una
fila nueva con tu correo y rol `ADMIN` si todavía no existe.

Desde ahí, todo lo demás (agregar más usuarios, crear torneos) se hace
desde `/admin` en la propia aplicación.

## Estructura relevante

```
src/
  db/schema.ts            modelo de datos (Drizzle)
  lib/bracket.ts           motor de generación de brackets (puro, sin DB)
  lib/tournament-engine.ts  orquesta bracket.ts + DB (iniciar torneo, avanzar resultados)
  lib/auth.ts / auth.config.ts   Auth.js (Google/Microsoft, split edge-safe)
  app/(públicas)/           landing, /torneos/[slug]
  app/admin/                panel de administración
  app/partidos/[id]          reportar resultado / impugnar
  app/api/                  endpoints REST usados por los formularios
```

## Motor de brackets

`src/lib/bracket.ts` genera el cuadro completo en memoria (sin tocar la
base de datos) para los 3 formatos, incluyendo resolución automática de
"byes" en cascada cuando el número de inscritos no es potencia de 2. Está
verificado con casos de prueba manuales (ver historial de desarrollo) para
5, 6 y 8 participantes en cada formato.

## Producción

Importante: al usar SQLite en un archivo local (`local.db`) y capturas en
`/public/uploads`, la app necesita **disco persistente**. Esto descarta
Vercel/plataformas serverless puras para este modo MVP. Dos caminos:

1. **Más simple para el MVP**: desplegar en un host con disco persistente
   —Railway, Fly.io, Render o una VPS— dejando `local.db` y
   `/public/uploads` en un volumen persistente.
2. **Cuando el proyecto crezca**: mover `DATABASE_URL` a
   [Turso](https://turso.tech) (SQLite serverless, mismo driver, sin
   cambiar código) y `src/lib/storage.ts` a un bucket S3 compatible
   (Cloudflare R2 / Supabase Storage). Con eso sí queda 100% compatible con
   Vercel u otro serverless.

En cualquier caso: configura `NEXTAUTH_URL` y los redirect URIs de OAuth
con el dominio real, y genera un `AUTH_SECRET` nuevo para producción
(`npx auth secret`).
