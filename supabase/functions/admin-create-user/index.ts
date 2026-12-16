// Edge Function: crea una cuenta de Supabase Auth y su perfil.
// Solo la puede llamar una sesión con rol "admin". La clave service_role vive
// únicamente aquí (variable de entorno del servidor), nunca en el navegador.
//
// Despliegue: supabase functions deploy admin-create-user
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

const EMAIL_PATTERN = /^[^@\s]+@(estud\.usfq\.edu\.ec|usfq\.edu\.ec)$/i;
const ROLES = ["student", "professor", "admin"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "method" });

  const url = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  // Quién llama: se valida el JWT de la sesión y su rol en profiles.
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: caller, error: callerError } = await admin.auth.getUser(token);
  if (callerError || !caller?.user) return reply(401, { error: "auth" });
  const { data: callerProfile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", caller.user.id)
    .single();
  if (callerProfile?.role !== "admin") return reply(403, { error: "not-admin" });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply(400, { error: "body" });
  }

  const email = String(body.email || "").trim().toLowerCase();
  const name = String(body.name || "").trim();
  const password = String(body.password || "");
  const role = ROLES.includes(String(body.role)) ? String(body.role) : "student";
  if (!EMAIL_PATTERN.test(email)) return reply(400, { error: "email" });
  if (!name) return reply(400, { error: "name" });
  if (password.length < 8) return reply(400, { error: "password" });

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (createError || !created?.user) {
    const duplicate = /already|registered|exists/i.test(createError?.message || "");
    return reply(duplicate ? 409 : 400, { error: duplicate ? "duplicate" : "create", message: createError?.message });
  }

  // El trigger handle_new_user ya creó el perfil; aquí se completan los datos.
  const subjects = Array.isArray(body.subjects) ? body.subjects.map(String) : [];
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .upsert({
      id: created.user.id,
      email,
      name,
      role,
      semester: role === "student" ? Number(body.semester) || 1 : null,
      subjects: role === "admin" ? [] : subjects,
      usage_level: String(body.usageLevel || "Medio"),
    })
    .select()
    .single();
  if (profileError) return reply(500, { error: "profile", message: profileError.message });

  return reply(200, { profile });
});
