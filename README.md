# Products Microservice

Microservicio de productos hecho con NestJS 12. Se comunica por **TCP** (no expone rutas HTTP) y guarda los datos en SQLite mediante Prisma 7.

## Tecnologías

- NestJS 12 con `@nestjs/microservices` (transporte TCP)
- Prisma 7 sobre SQLite, con el adaptador `better-sqlite3`
- `class-validator` y `class-transformer` para validar los mensajes
- Joi para validar las variables de entorno
- Vitest, oxlint y Prettier

## Puesta en marcha

Requisitos: Node.js y pnpm.

1. Instalar las dependencias:

   ```bash
   pnpm install
   ```

2. Crear el archivo `.env` a partir de `.env.template`:

   ```bash
   cp .env.template .env
   ```

3. Aplicar las migraciones y generar el cliente de Prisma:

   ```bash
   npx prisma migrate dev
   npx prisma generate
   ```

4. Levantar el microservicio en modo desarrollo:

   ```bash
   pnpm start:dev
   ```

### Variables de entorno

| Variable       | Obligatoria | Descripción                    | Ejemplo         |
| -------------- | ----------- | ------------------------------ | --------------- |
| `PORT`         | Sí          | Puerto TCP del microservicio   | `3001`          |
| `DATABASE_URL` | Sí          | Ruta de la base de datos SQLite | `file:./dev.db` |

Si falta alguna, la aplicación no arranca.

## Mensajes disponibles

Todos usan el patrón request-response, con un objeto `{ cmd }` como patrón.

| Patrón (`cmd`)      | Datos enviados            | Respuesta                                  |
| ------------------- | ------------------------- | ------------------------------------------ |
| `create_product`    | `{ name, price }`         | El producto creado                         |
| `find_all_products` | `{ page?, limit? }`       | Lista paginada de productos disponibles    |
| `find_one_product`  | `{ id }`                  | El producto                                |
| `update_product`    | `{ id, name?, price? }`   | El producto actualizado                    |
| `delete_product`    | `{ id }`                  | El producto marcado como no disponible     |

### Reglas de validación

- `name`: texto, único.
- `price`: número mayor o igual que 0, con un máximo de 4 decimales.
- `page` y `limit`: enteros positivos. Por defecto, `1` y `10`.
- `id`: en `update_product` debe ser un número positivo. En `find_one_product` y `delete_product` debe ser un entero, y se acepta también como texto numérico.
- No se admiten propiedades distintas de las indicadas en `create_product`, `update_product` y `find_all_products`.

### Ejemplo de cliente

Desde otra aplicación NestJS o un script de Node con `@nestjs/microservices`:

```ts
import { ClientProxyFactory, Transport } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

const client = ClientProxyFactory.create({
  transport: Transport.TCP,
  options: { port: 3001 },
});

const product = await firstValueFrom(
  client.send({ cmd: 'create_product' }, { name: 'Teclado', price: 25.5 }),
);
```

Respuesta:

```json
{
  "id": 1,
  "name": "Teclado",
  "price": 25.5,
  "available": true,
  "createdAt": "2026-11-30T12:00:00.000Z",
  "updatedAt": "2026-11-30T12:00:00.000Z"
}
```

Respuesta de `find_all_products`:

```json
{
  "data": [
    {
      "id": 1,
      "name": "Teclado",
      "price": 25.5,
      "available": true,
      "createdAt": "2026-11-30T12:00:00.000Z",
      "updatedAt": "2026-11-30T12:00:00.000Z"
    }
  ],
  "meta": { "total": 1, "page": 1, "lastPage": 1 }
}
```

### Borrado lógico

`delete_product` no elimina el registro: pone `available` en `false`. Ese producto deja de aparecer en `find_all_products`, pero `find_one_product` todavía lo devuelve.

### Errores

Por ahora, cualquier error (datos no válidos, producto inexistente o nombre repetido) llega al cliente con la misma respuesta:

```json
{ "status": "error", "message": "Internal server error" }
```

El detalle de algunos errores, como el nombre repetido, se puede ver en los logs del servidor.

## Base de datos

Modelo `Product`:

| Campo       | Tipo       | Notas                          |
| ----------- | ---------- | ------------------------------ |
| `id`        | `Int`      | Clave primaria, autoincremental |
| `name`      | `String`   | Único                          |
| `price`     | `Float`    |                                |
| `available` | `Boolean`  | `true` por defecto, indexado   |
| `createdAt` | `DateTime` | Fecha de creación              |
| `updatedAt` | `DateTime` | Fecha de última actualización  |

Después de modificar `prisma/schema.prisma`:

```bash
npx prisma migrate dev --name <nombre>
npx prisma generate
```

El cliente de Prisma se genera en `generated/prisma/`, que no se sube a Git.

## Scripts

| Comando           | Descripción                          |
| ----------------- | ------------------------------------ |
| `pnpm start:dev`  | Servidor en modo watch               |
| `pnpm build`      | Compila el proyecto en `dist/`       |
| `pnpm start:prod` | Ejecuta la versión compilada         |
| `pnpm lint`       | Revisa el código con oxlint          |
| `pnpm format`     | Formatea `src/` y `test/`            |
| `pnpm test`       | Pruebas unitarias (`*.spec.ts`)      |
| `pnpm test:e2e`   | Pruebas e2e (`test/*.e2e-spec.ts`)   |

> `pnpm test:e2e` falla actualmente: `test/app.e2e-spec.ts` sigue siendo la prueba HTTP de la plantilla inicial.

## Estructura

```text
prisma/            Esquema y migraciones
src/
├── common/        DTOs compartidos (paginación)
├── config/        Carga y validación de variables de entorno
├── prisma/        PrismaService y PrismaModule
├── products/      Controlador, servicio y DTOs de productos
├── app.module.ts
└── main.ts        Arranque del microservicio TCP
test/              Pruebas e2e
```
