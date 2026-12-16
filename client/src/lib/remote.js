import { supabase } from "./supabase";
import { CATEGORIES } from "../data/catalog";

// ------------------------------------------------------------ conversión
// Las pantallas usan los mismos objetos que el prototipo local; aquí se
// traducen a filas de Supabase y viceversa.

export function profileFromRow(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    semester: row.semester,
    subjects: row.subjects || [],
    usageLevel: row.usage_level,
    reliability: row.reliability,
    incidents: row.incidents || [],
    blockedUntil: row.blocked_until,
    createdAt: row.created_at,
  };
}

function profileToRow(user) {
  return {
    name: user.name,
    email: user.email,
    role: user.role,
    semester: user.semester,
    subjects: user.subjects || [],
    usage_level: user.usageLevel,
    reliability: user.reliability,
    incidents: user.incidents || [],
    blocked_until: user.blockedUntil,
  };
}

function categoryFromRow(row) {
  return { es: row.name_es, en: row.name_en, icon: row.icon };
}

function resourceFromRow(row, categories) {
  return {
    id: row.id,
    kind: row.kind,
    categoryKey: row.category_key,
    category: categories[row.category_key] || { es: row.category_key, en: row.category_key },
    name: { es: row.name_es, en: row.name_en },
    description: { es: row.description_es, en: row.description_en },
    image: row.image,
    gallery: row.gallery,
    components: row.components,
    capacity: row.capacity,
    location: row.location,
    soloProfesores: row.solo_profesores,
    extendedHours: row.extended_hours,
    popular: row.popular,
    units: (row.resource_units || [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order || a.label.localeCompare(b.label))
      .map((unit) => ({ id: unit.id, label: unit.label, status: unit.status })),
  };
}

function resourceToRow(resource, sortOrder) {
  return {
    id: resource.id,
    kind: resource.kind,
    category_key: resource.categoryKey,
    name_es: resource.name.es,
    name_en: resource.name.en,
    description_es: resource.description?.es || "",
    description_en: resource.description?.en || "",
    image: resource.image || null,
    gallery: resource.gallery || null,
    components: resource.components || null,
    capacity: resource.capacity ?? null,
    location: resource.location || "",
    solo_profesores: Boolean(resource.soloProfesores),
    extended_hours: Boolean(resource.extendedHours),
    popular: Boolean(resource.popular),
    ...(sortOrder === undefined ? {} : { sort_order: sortOrder }),
  };
}

function unitToRow(resourceId, unit, index) {
  return { id: unit.id, resource_id: resourceId, label: unit.label, status: unit.status, sort_order: index + 1 };
}

function orderFromRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    status: row.status,
    fromDate: row.from_date,
    fromTime: row.from_time,
    toDate: row.to_date,
    toTime: row.to_time,
    items: row.items || [],
    note: row.note || "",
    createdAt: row.created_at,
    history: row.history || [],
    rejectionReason: row.rejection_reason || "",
    cancellationReason: row.cancellation_reason || "",
  };
}

export function orderToRow(order) {
  return {
    id: order.id,
    user_id: order.userId,
    status: order.status,
    from_date: order.fromDate,
    from_time: order.fromTime,
    to_date: order.toDate,
    to_time: order.toTime,
    items: order.items,
    note: order.note || "",
    history: order.history,
    rejection_reason: order.rejectionReason || "",
    cancellation_reason: order.cancellationReason || "",
  };
}

export function emailToRow(email) {
  return {
    id: email.id,
    order_id: email.orderId,
    to_email: email.to,
    subject: email.subject,
    body: email.body,
    type: email.type,
    created_at: email.at,
  };
}

function emailFromRow(row) {
  return {
    id: row.id,
    orderId: row.order_id,
    to: row.to_email,
    subject: row.subject,
    body: row.body,
    type: row.type,
    at: row.created_at,
  };
}

// Reservas de otras personas que solo sirven para calcular disponibilidad.
function busyFromRow(row, index) {
  return {
    id: `busy-${index}`,
    userId: null,
    status: row.status,
    fromDate: row.from_date,
    fromTime: row.from_time,
    toDate: row.to_date,
    toTime: row.to_time,
    items: row.items || [],
    history: [],
  };
}

function check({ data, error }) {
  if (error) throw error;
  return data;
}

// ------------------------------------------------------------ lectura
export async function loadRemoteData(userId) {
  const profileRow = check(await supabase.from("profiles").select("*").eq("id", userId).maybeSingle());
  if (!profileRow) {
    const error = new Error("Tu cuenta no tiene perfil en la base de datos.");
    error.code = "no-profile";
    throw error;
  }
  const me = profileFromRow(profileRow);
  const isAdmin = me.role === "admin";

  const [categoryRows, resourceRows, orderRows, emailRows, userRows, busyRows] = await Promise.all([
    supabase.from("resource_categories").select("*").order("sort_order").then(check),
    supabase
      .from("resources")
      .select("*, resource_units(*)")
      .order("sort_order")
      .order("created_at")
      .then(check),
    supabase.from("orders").select("*").order("created_at", { ascending: false }).then(check),
    supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(60).then(check),
    isAdmin ? supabase.from("profiles").select("*").order("name").then(check) : Promise.resolve([profileRow]),
    isAdmin ? Promise.resolve([]) : supabase.rpc("booked_slots").then(check),
  ]);

  // El catálogo de categorías es compartido por las pantallas que importan
  // CATEGORIES: se reemplaza su contenido por el de la base de datos.
  const categories = Object.fromEntries(categoryRows.map((row) => [row.key, categoryFromRow(row)]));
  for (const key of Object.keys(CATEGORIES)) delete CATEGORIES[key];
  Object.assign(CATEGORIES, categories);

  return {
    users: userRows.map(profileFromRow),
    resources: resourceRows.map((row) => resourceFromRow(row, categories)),
    orders: orderRows.map(orderFromRow),
    emails: emailRows.map(emailFromRow),
    busy: busyRows.map(busyFromRow),
  };
}

export async function nextOrderId() {
  return check(await supabase.rpc("next_order_id"));
}

export async function createAccount(payload) {
  const { data, error } = await supabase.functions.invoke("admin-create-user", { body: payload });
  if (error) {
    // El cuerpo de la respuesta trae el código de error de la función.
    let code = "create";
    try {
      const body = await error.context?.json?.();
      code = body?.error || code;
    } catch {
      // Sin cuerpo legible: error genérico.
    }
    if (error.name === "FunctionsFetchError" || error.name === "FunctionsRelayError") code = "function-missing";
    return { ok: false, error: code };
  }
  return { ok: true, user: profileFromRow(data.profile) };
}

// ------------------------------------------------------------ escritura
// Compara el último estado confirmado con el nuevo y envía solo lo que
// cambió. Las acciones del store crean objetos nuevos al modificar algo,
// así que basta comparar referencias.
function byId(list) {
  return new Map((list || []).map((item) => [item.id, item]));
}

export function diffState(base, next) {
  const changes = [];

  const baseUsers = byId(base.users);
  for (const user of next.users) {
    const prev = baseUsers.get(user.id);
    if (prev && prev !== user) changes.push({ table: "profiles", op: "update", id: user.id, row: profileToRow(user) });
  }

  const baseResources = byId(base.resources);
  next.resources.forEach((resource, index) => {
    const prev = baseResources.get(resource.id);
    if (prev === resource) return;
    if (!prev) {
      changes.push({ table: "resources", op: "insert", row: resourceToRow(resource, -index) });
    } else {
      const row = resourceToRow(resource);
      const prevRow = resourceToRow(prev);
      if (JSON.stringify(row) !== JSON.stringify(prevRow)) {
        changes.push({ table: "resources", op: "update", id: resource.id, row });
      }
    }
    const prevUnits = byId(prev?.units);
    resource.units.forEach((unit, unitIndex) => {
      const prevUnit = prevUnits.get(unit.id);
      if (!prevUnit) {
        changes.push({ table: "resource_units", op: "insert", row: unitToRow(resource.id, unit, unitIndex) });
      } else if (prevUnit !== unit) {
        changes.push({
          table: "resource_units",
          op: "update",
          id: unit.id,
          row: { label: unit.label, status: unit.status },
        });
      }
    });
  });

  const baseOrders = byId(base.orders);
  for (const order of next.orders) {
    const prev = baseOrders.get(order.id);
    if (!prev) changes.push({ table: "orders", op: "insert", row: orderToRow(order) });
    else if (prev !== order) changes.push({ table: "orders", op: "update", id: order.id, row: orderToRow(order) });
  }

  const baseEmails = byId(base.emails);
  for (const email of next.emails) {
    if (!baseEmails.has(email.id)) changes.push({ table: "notifications", op: "insert", row: emailToRow(email) });
  }

  return changes;
}

// Orden de escritura: perfiles y catálogo antes que reservas, y reservas
// antes que sus correos.
const TABLE_ORDER = ["profiles", "resources", "resource_units", "orders", "notifications"];

export async function pushChanges(changes) {
  const sorted = changes
    .slice()
    .sort((a, b) => TABLE_ORDER.indexOf(a.table) - TABLE_ORDER.indexOf(b.table));
  for (const change of sorted) {
    if (change.op === "insert") {
      const { error } = await supabase.from(change.table).insert(change.row);
      if (error) throw error;
      continue;
    }
    // Un UPDATE que RLS no permite no da error: simplemente no toca filas.
    const { data, error } = await supabase.from(change.table).update(change.row).eq("id", change.id).select("id");
    if (error) throw error;
    if (!data?.length) throw new Error(`Sin permiso para modificar ${change.table} ${change.id}.`);
  }
}
