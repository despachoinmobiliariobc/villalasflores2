# Fraccionamiento Villa Las Flores — Manejo de lotes

Copia del flujo de **Manejo Lotes (Terrenos Tijuana)** con branding propio y stack separado:
**GitHub / Vercel / Supabase** aparte del otro desarrollo.

App estática (HTML/CSS/JS) + Supabase (Auth, Postgres, Storage).

## Paleta Villa Las Flores

| Rol | Hex |
|-----|-----|
| Primario (café) | `#3F271E` |
| Secundario (arena) | `#E3CF9F` |
| Fondo UI | `#FAF7F1` |

Tipografías: **Outfit** (títulos), **Source Sans 3** (texto), **Great Vibes** (frase "Sección Orquídeas").

## Clave catastral

Módulo nuevo, pensado para el aviso catastral de cada lote.

- **Captura**: ficha del lote → botón *Capturar*. Se guardan solo los datos útiles del aviso:
  clave catastral, manzana, lote y fecha. El resto de la información de la notificación no se captura ni se muestra.
- **Archivo**: la *Notificación catastral* (PDF o foto) sube al bucket `archivos` y queda en la ficha del lote;
  si el lote ya tiene comprador, también se copia a la carpeta **Documentos** de su expediente.
- **Búsqueda**: en *Clientes → buscar* escribe `clave catastral: 4-AE001001` (o solo `4-AE001001`).
  Primero sale el **lote con su manzana y la clave catastral**; debajo, el cliente.
  Si no hay resultados aparece *Registrar esta clave en un lote*.
- La clave también se captura en *Editar lote → Terreno*.

## 1. Supabase (proyecto nuevo, aparte)

1. Crea un proyecto en Supabase **aparte** del de Manejo Lotes / Terrenos Tijuana.
2. SQL Editor → ejecuta en orden `sql/01_schema.sql` y, si aplica, `sql/08_storage_archivos.sql`.
3. Pon URL y publishable key en `supabase-adapter.js` (líneas 4 y 5):

```js
const SUPABASE_URL = 'https://TU-PROYECTO.supabase.co';
const SUPABASE_KEY = 'TU_SUPABASE_PUBLISHABLE_KEY';
```

4. Authentication → Users → crea el primer usuario (queda `admin` por trigger).
5. Recarga la app. Mientras falten URL y llave, la app muestra la pantalla de configuración con los pasos.

## 2. GitHub

Repo (privado): https://github.com/polarenergymx/fraccionamiento-villa-las-flores
Rama `main`. Este desarrollo **no** comparte repositorio con Manejo Lotes.

## 3. Vercel (aparte)

1. `npx vercel login` (o `vercel --token <TOKEN>`).
2. En esta carpeta:

```bash
npx vercel --prod
```

3. Import → Framework Preset **Other** → Root = esta carpeta. `vercel.json` ya está listo para sitio estático.
4. También puedes crearlo desde la web: Vercel → Add New → Project → importa el repo de arriba.

## Notas

- Misma lógica de lotes/clientes/cobranza/contratos que Manejo Lotes.
- Nombre de app por defecto: **Fraccionamiento Villa Las Flores** (editable en Configuración).
- No compartir keys ni base de datos con el otro desarrollo.
- Frase de marca: *"Sección Orquídeas"*.
