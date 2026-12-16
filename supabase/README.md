# COCOA Reserva con Supabase

La app guarda usuarios, catálogo, reservas, incidentes y correos en Supabase, y
usa Supabase Auth para el inicio de sesión. Si `client/.env.local` no tiene las
variables de Supabase, la app sigue funcionando como prototipo local
(localStorage y acceso de demostración).

## Archivos

| Archivo | Qué hace |
| --- | --- |
| `schema.sql` | Tablas, reglas de seguridad (RLS), triggers y funciones. Se puede volver a ejecutar. |
| `seed.sql` | Catálogo inicial: 30 equipos y 5 kits de EZRentOut, más los 6 espacios del prototipo. No pisa datos existentes. |
| `functions/admin-create-user/` | Edge Function para que bodega cree cuentas desde la app. |
| `scripts/build-seed.mjs` | Regenera `seed.sql` desde `docs/catalogo_demo_estudiantes/catalogo_demo.sql`. |

## Puesta en marcha

### 1. Crear las tablas y cargar el catálogo

En Supabase → **SQL Editor** → **New query**, pega y ejecuta `schema.sql`.
Después, en otra consulta, pega y ejecuta `seed.sql`.

`schema.sql` usa tablas propias (`resources`, `resource_units`, `orders`…), así
que no choca con las tablas del script de EZRentOut si ya lo ejecutaste.

### 2. Cerrar el registro público

Authentication → **Sign In / Providers**:

- Desactiva **Allow new users to sign up**. Las cuentas las crea bodega.
- Deja activado el proveedor **Email**.

### 3. Crear la cuenta de bodega

1. Authentication → **Users** → **Add user** → **Create new user**.
2. Correo `bodega@usfq.edu.ec` (o el que uses), una contraseña y
   **Auto Confirm User** marcado.
3. En el SQL Editor, dale el rol de administrador:

   ```sql
   update public.profiles set role = 'admin', name = 'Bodega COCOA'
   where email = 'bodega@usfq.edu.ec';
   ```

Toda cuenta nueva recibe un perfil automáticamente: `@estud.usfq.edu.ec` entra
como estudiante y `@usfq.edu.ec` como profesor. El rol de administrador solo se
da desde SQL o desde **Usuarios** en el panel de bodega.

### 4. Conectar la app

Supabase → **Project Settings** → **API**. Copia la **Project URL** y la clave
**anon / publishable**. Nunca uses la clave `service_role` en la app.

```powershell
Copy-Item client/.env.example client/.env.local
```

Completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en `client/.env.local`
y reinicia `npm run dev`.

### 5. Render

En el servicio de Render → **Environment**, agrega `VITE_SUPABASE_URL` y
`VITE_SUPABASE_ANON_KEY` con los mismos valores y haz **Manual Deploy**. Vite
las incrusta al compilar, así que cada cambio de valor necesita un nuevo deploy.

En Supabase → Authentication → **URL Configuration**, pon la URL de Render
(`https://cocoa-reserva.onrender.com`) como **Site URL**.

### 6. Crear cuentas desde la app (opcional)

El botón **Crear usuario** del panel usa la Edge Function `admin-create-user`,
que tiene la clave de servicio en el servidor. Para desplegarla:

```powershell
npx supabase login
```

```powershell
npx supabase functions deploy admin-create-user --no-verify-jwt --project-ref TU-PROJECT-REF
```

El `project-ref` es el código de la URL (`https://<project-ref>.supabase.co`).
También se puede crear desde Supabase → **Edge Functions** → **Deploy a new
function** → **Via Editor**, con el nombre `admin-create-user` y el contenido de
`functions/admin-create-user/index.ts`. En ese caso, en **Settings** de la
función, desactiva **Verify JWT with legacy secret** y guarda.

La verificación del gateway va apagada porque los proyectos nuevos firman las
sesiones con claves JWT nuevas y el gateway las rechazaría. La función valida
la sesión por su cuenta y exige rol de administrador.

Sin la función, crea las cuentas como en el paso 3 y ajusta rol, semestre y
materias desde **Usuarios** en el panel.

## Qué protege la base de datos

- Cada estudiante solo ve sus reservas, su perfil y sus correos.
- Una solicitud nueva siempre queda **Pendiente**, a nombre de quien la crea,
  y se rechaza si la cuenta está bloqueada o pide recursos solo para profesores.
- El solicitante solo puede cancelar su solicitud, con al menos una hora de
  anticipación. Aprobar, rechazar, editar ítems, registrar retiros y
  devoluciones queda para bodega.
- Solo bodega edita catálogo, perfiles, confiabilidad e incidentes.
- La disponibilidad usa `booked_slots()`, que muestra qué unidades están
  ocupadas sin exponer quién las reservó.

## Pendientes conocidos

- **Correos**: se registran en la tabla `notifications`, pero no se envían.
- **Contraseñas olvidadas**: bodega las restablece en Authentication → Users.
- **Fotos**: 18 fotos de `docs/catalogo_demo_estudiantes/fotos` todavía no están
  en `client/public/catalogo`, así que 10 equipos muestran un ícono en lugar de
  foto. Antes de
  publicarlas, confirma que el equipo autoriza subirlas al repositorio. Luego
  cópialas, ejecuta `node supabase/scripts/build-seed.mjs` y actualiza la
  columna `image` de esos recursos.
