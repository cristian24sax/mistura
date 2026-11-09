# Configuración de Gemini en Mistura

Esta guía explica cómo configurar Gemini para que Mistura genere sugerencias de platos peruanos.

## 1. Obtener la clave de Gemini

1. Ingresa a [Google AI Studio](https://aistudio.google.com/).
2. Inicia sesión con tu cuenta de Google.
3. Crea una API key desde la sección de claves.
4. Copia la clave y guárdala temporalmente en un lugar seguro.

No compartas la clave ni la subas a GitHub.

## 2. Dónde colocar cada variable

Mistura utiliza dos tipos de variables:

- Variables públicas del frontend, que comienzan con `VITE_`.
- Secretos privados del backend, que utiliza la Edge Function de Supabase.

### Variables públicas en `.env`

Crea o edita el archivo `.env` en la raíz del proyecto:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-anon-de-supabase
VITE_AI_SUGGESTIONS_URL=https://tu-proyecto.supabase.co/functions/v1/suggest-menu
```

Estas variables son utilizadas por React/Vite:

| Variable | Uso |
| --- | --- |
| `VITE_SUPABASE_URL` | URL del proyecto de Supabase. |
| `VITE_SUPABASE_ANON_KEY` | Clave pública `anon` de Supabase. |
| `VITE_AI_SUGGESTIONS_URL` | URL de la Edge Function que consulta Gemini. |

Después de modificar `.env`, reinicia el servidor:

```powershell
npm run dev
```

### Secretos privados en Supabase

La clave de Gemini **no debe colocarse como `VITE_GEMINI_API_KEY`** porque quedaría expuesta en el navegador.

Agrega estos valores en Supabase, dentro de **Project Settings > Edge Functions > Secrets**:

```text
GEMINI_API_KEY=tu-clave-de-google-ai-studio
GEMINI_MODEL=gemini-3.5-flash-lite
```

La Edge Function [suggest-menu/index.ts](./supabase/functions/suggest-menu/index.ts) lee estas variables desde `Deno.env`.

`GEMINI_MODEL` es opcional. Si no lo agregas, la función utiliza `gemini-3.5-flash-lite` por defecto. Este modelo está orientado a tareas rápidas y de alto volumen. Si Google cambia la disponibilidad del nivel gratuito, puedes reemplazarlo por otro modelo disponible en tu cuenta.

## 3. Desplegar la función

Desde PowerShell, en la carpeta del proyecto:

```powershell
cd C:\Users\crist\Documents\mistura
npx supabase@latest login
npx supabase@latest link --project-ref TU_PROJECT_REF
npx supabase@latest functions deploy suggest-menu
```

`TU_PROJECT_REF` es el identificador incluido en la URL de Supabase:

```text
https://TU_PROJECT_REF.supabase.co
```

La URL final de la función será:

```text
https://TU_PROJECT_REF.supabase.co/functions/v1/suggest-menu
```

Esa misma URL debe estar en `VITE_AI_SUGGESTIONS_URL`.

## 4. Aplicar la migración de base de datos

Antes de guardar los nuevos datos, ejecuta el contenido de [001_mvp_participants.sql](./supabase/migrations/001_mvp_participants.sql) en el **SQL Editor** de Supabase.

La migración agrega estos campos a `participants`:

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `category` | `text` | Categoría del aporte: entrada, fondo, postre, bebida, etc. |
| `servings` | `integer` | Cantidad de porciones que prepara la familia. |
| `dietary_notes` | `text` | Alergias, restricciones u observaciones. |
| `status` | `text` | Estado del aporte, inicialmente `Confirmado`. |

También agrega validaciones para evitar cantidades menores o iguales a cero e incluye un índice para buscar por categoría.

## 5. Cómo probar la integración

1. Ejecuta la aplicación:

   ```powershell
   npm run dev
   ```

2. Registra dos o más familias.
3. Agrega platos como ceviche, causa o arroz con pollo.
4. Presiona **Sugerir platos**.
5. La aplicación enviará el menú actual a la Edge Function.
6. Gemini devolverá hasta cuatro recomendaciones.

Si `VITE_AI_SUGGESTIONS_URL` no está configurada, Mistura utilizará el catálogo local como respaldo y no hará ninguna llamada externa.

## 6. Errores frecuentes

### `GEMINI_API_KEY no está configurada`

La clave no está registrada en los secretos de la Edge Function. Agrégala en Supabase y vuelve a desplegar:

```powershell
npx supabase@latest functions deploy suggest-menu
```

### Error `401 Unauthorized`

Verifica que `VITE_SUPABASE_ANON_KEY` esté correctamente configurada en `.env` y reinicia Vite.

### Error `404`

Verifica que la URL termine exactamente en:

```text
/functions/v1/suggest-menu
```

No agregues `/index.ts`.

### Error de columnas inexistentes

Ejecuta nuevamente la migración SQL antes de registrar familias con los nuevos campos.

## 7. Seguridad

- Nunca pongas `GEMINI_API_KEY` dentro de una variable `VITE_`.
- No subas `.env` al repositorio.
- No compartas capturas donde aparezca la clave.
- Si la clave se expone, revócala y genera una nueva.
- Mantén la clave únicamente en los secretos de Supabase.
