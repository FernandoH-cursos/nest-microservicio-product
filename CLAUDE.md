# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Correcciones a AGENTS.md

Parte de AGENTS.md describe la plantilla inicial de Nest. Donde contradiga esta sección, vale esta:

- El proyecto es **CommonJS** (`"type": "commonjs"`), no ESM. Los imports relativos van **sin extensión** (ni `.js` ni `.ts`), también en el código que genere `nest g`.
- `AppController` y `AppService` ya no existen.
- La validación usa `class-validator` con `ValidationPipe`.
- `main.ts` escucha en `PORT`, que es obligatorio.

## Comandos

Se usa pnpm.

```bash
pnpm install
pnpm start:dev                       # servidor en modo watch
pnpm build && pnpm start:prod
pnpm lint                            # oxlint con reglas que usan tipos
pnpm format                          # prettier sobre src/ y test/
pnpm test                            # unitarios (*.spec.ts)
pnpm test src/ruta/archivo.spec.ts   # un solo archivo
pnpm test -t "nombre del test"       # un solo test por nombre
pnpm test:e2e                        # test/*.e2e-spec.ts
npx prisma migrate dev --name <nombre>
npx prisma generate                  # necesario tras clonar y tras cambiar el esquema
```

Estado de las pruebas: todavía no hay ningún `*.spec.ts` (`pnpm test` sale con error), y `test/app.e2e-spec.ts` es la muestra de la plantilla, que falla porque `GET /` ya no existe.

## Arquitectura

Microservicio de productos con NestJS 12, de momento expuesto por HTTP (`/products`). `AppModule` importa `ProductsModule`, y este importa `PrismaModule`, que exporta `PrismaService`.

**Configuración.** `src/config/envs.ts` carga `.env`, valida con Joi y exporta `envs`. No se usa `@nestjs/config`. Una variable nueva se añade en la interfaz, en el esquema Joi, en el objeto `envs` y en `.env.template`.

**Validación.** El `ValidationPipe` global de `main.ts` usa `whitelist` y `forbidNonWhitelisted`, así que toda propiedad aceptada en un body necesita un decorador en su DTO. Los tests e2e crean la app sin `main.ts` y deben registrar el pipe ellos mismos.

**Persistencia.** Prisma **7** sobre SQLite con el adaptador `better-sqlite3`:

- `PrismaService` extiende `PrismaClient` y construye el adaptador con `envs.DATABASE_URL`.
- La CLI no lee esa configuración: usa `prisma.config.ts`, que toma `DATABASE_URL` por su cuenta.
- El cliente se genera en `generated/prisma/` (raíz, fuera de `src/`, ignorado por Git). Los tipos de los modelos se importan desde `generated/prisma/client`, no desde `@prisma/client`.
- `prisma`, `@prisma/client` y el adaptador deben estar en la misma versión mayor. Las skills `prisma-*` también cubren Prisma 8, cuyos comandos no aplican aquí.
- pnpm solo ejecuta los scripts de instalación listados en `pnpm.onlyBuiltDependencies`; sin ellos no se compila el binario de SQLite.

**Compilación.** `tsconfig.build.json` incluye `src/` y `generated/`, por lo que la salida queda en `dist/src/` y `dist/generated/`, y la entrada de producción es `dist/src/main`.
