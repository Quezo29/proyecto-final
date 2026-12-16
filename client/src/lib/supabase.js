import { createClient } from "@supabase/supabase-js";

// Solo la URL del proyecto y la clave pública (anon / publishable) van al
// navegador. La clave service_role nunca se usa en el cliente.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Sin variables de entorno la app sigue funcionando como prototipo local
// (datos en localStorage y acceso de demostración).
export const supabaseEnabled = Boolean(url && key);

export const supabase = supabaseEnabled
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;
