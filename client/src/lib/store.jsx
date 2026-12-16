import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createSeedState } from "../data/seed";
import { CATEGORIES, RESOURCES, getResource, getUnit, setRuntimeResources } from "../data/catalog";
import {
  MAX_CART_AGE_MS,
  addDaysISO,
  nextBusinessDay,
  parseDateTime,
  todayISO,
  validateRange,
} from "./dates";
import {
  canMarkNoPickup,
  canRegisterLate,
  findApprovalConflicts,
  getOrderRange,
  isApprovalExpired,
  getUnitAvailability,
  getUnitReservations,
  isBlockingOrder,
  orderHasUnit,
} from "./availability";
import { supabase, supabaseEnabled } from "./supabase";
import { createAccount, diffState, emailToRow, loadRemoteData, nextOrderId, orderToRow, pushChanges } from "./remote";

const STORAGE_KEY = "cocoa-reserva-state-v1";
// Con Supabase solo se guardan en el navegador las preferencias y el carrito.
const PREFS_KEY = "cocoa-reserva-prefs-v1";
const REMOTE = supabaseEnabled;
const EMAIL_PATTERN = /^[^@\s]+@(estud\.usfq\.edu\.ec|usfq\.edu\.ec)$/i;
export const DEMO_PASSWORD = "cocoa-reserva";
const BODEGA_EMAIL = "bodega@usfq.edu.ec";
const StoreContext = createContext(null);

function hydrateState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1) return createSeedState();
    // Completa estructuras nuevas sin perder datos del usuario.
    const seed = createSeedState();
    const savedResources = parsed.resources || seed.resources;
    const savedById = new Map(savedResources.map((resource) => [resource.id, resource]));
    const defaultsById = new Map(RESOURCES.map((resource) => [resource.id, resource]));
    // Agrega recursos nuevos del catálogo sin perder unidades o ediciones del panel
    // y completa imágenes/componentes que falten en estados ya guardados.
    const resources = [
      ...savedResources.map((resource) => {
        const defaults = defaultsById.get(resource.id);
        if (!defaults) return resource;
        return {
          ...resource,
          image: resource.image || defaults.image,
          gallery: resource.gallery || defaults.gallery,
          components: resource.components || defaults.components,
        };
      }),
      ...RESOURCES.filter((resource) => !savedById.has(resource.id)),
    ];
    // Un horario guardado que ya empezó no sirve para una nueva solicitud.
    const savedRange = parsed.draftRange;
    const savedStart = savedRange && parseDateTime(savedRange.fromDate, savedRange.fromTime);
    const draftRange = savedStart && savedStart.getTime() > Date.now() ? savedRange : seed.draftRange;
    const users = parsed.users || seed.users;
    const session = parsed.session || seed.session;
    const sessionUser = users.find((user) => user.id === session.userId);
    return {
      ...seed,
      ...parsed,
      session: {
        ...session,
        adminId:
          session.adminId !== undefined
            ? session.adminId
            : sessionUser?.role === "admin"
              ? sessionUser.id
              : null,
      },
      resources,
      // Renombra el correo del estudiante demo en estados ya guardados.
      users: (parsed.users || seed.users).map((user) =>
        user.id === "u-ricardo" && user.email === "ricardo.quezada@estud.usfq.edu.ec"
          ? { ...user, email: "rquezada@estud.usfq.edu.ec" }
          : user
      ),
      cart: parsed.cart || { items: [], note: "", updatedAt: null },
      draftRange,
    };
  } catch {
    return createSeedState();
  }
}

function freshDraftRange(saved, fallback) {
  const start = saved && parseDateTime(saved.fromDate, saved.fromTime);
  return start && start.getTime() > Date.now() ? saved : fallback;
}

// Estado inicial con Supabase: sin datos hasta iniciar sesión.
function createRemoteState() {
  const seed = createSeedState();
  let prefs = {};
  try {
    prefs = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") || {};
  } catch {
    prefs = {};
  }
  return {
    ...seed,
    lang: prefs.lang || seed.lang,
    session: { userId: null, view: "student", returnUserId: null, adminId: null },
    users: [],
    resources: [],
    orders: [],
    emails: [],
    busy: [],
    cart: prefs.cart || seed.cart,
    draftRange: freshDraftRange(prefs.draftRange, seed.draftRange),
    nextOrderNumber: null,
  };
}

function clearRemoteData(prev) {
  return {
    ...prev,
    session: { userId: null, view: "student", returnUserId: null, adminId: null },
    users: [],
    resources: [],
    orders: [],
    emails: [],
    busy: [],
    cart: { items: [], note: "", updatedAt: null },
  };
}

function uniqueId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function slugify(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);
}

function emailSubject(type, order) {
  switch (type) {
    case "approved":
      return `Tu reserva ${order.id} fue aprobada`;
    case "rejected":
      return `Tu reserva ${order.id} fue rechazada`;
    case "cancelled":
      return `Tu reserva ${order.id} fue cancelada`;
    case "cancelled_notice":
      return `El solicitante canceló la reserva ${order.id}`;
    case "edited":
      return `Bodega COCOA modificó tu solicitud ${order.id}`;
    case "no_pickup":
      return `Tu reserva ${order.id} fue cerrada por no retirado`;
    case "late":
      return "Devolución pendiente: 30 minutos de retraso";
    case "in_progress":
      return `Retiro registrado para ${order.id}`;
    case "returned":
      return `Devolución registrada para ${order.id}`;
    default:
      return `Recibimos tu solicitud ${order.id}`;
  }
}

function emailBody(type, order, detail = "") {
  switch (type) {
    case "approved":
      return "La orden completa fue aprobada. Descarga tu comprobante y retira en bodega.";
    case "rejected":
      return `El administrador rechazó la orden. Motivo: ${detail || "No especificado"}.`;
    case "cancelled":
      return detail
        ? `La reserva se canceló y los ítems quedaron libres. Motivo: ${detail}.`
        : "La reserva se canceló y los ítems quedaron libres.";
    case "cancelled_notice":
      return `El solicitante canceló la reserva ${order.id}. Los ítems quedaron libres.`;
    case "edited":
      return `Bodega COCOA cambió los ítems de tu solicitud: ${detail}. Revisa el detalle en Mis reservas.`;
    case "no_pickup":
      return "No se registró el retiro dentro de la tolerancia de 30 minutos. La orden se cerró como Cancelada con motivo No retirado.";
    case "late":
      return "No registramos la devolución de la orden. Contacta a Bodega COCOA.";
    case "in_progress":
      return "El retiro quedó registrado. Recuerda devolver los ítems a la hora acordada.";
    case "returned":
      return "La devolución quedó registrada. Gracias por cuidar el equipo.";
    default:
      return "Tu solicitud está Pendiente de aprobación. Espera el correo de Bodega COCOA antes de retirar.";
  }
}

function buildEmail(type, order, user, detail = "") {
  return {
    id: uniqueId("mail"),
    orderId: order.id,
    to: user?.email || BODEGA_EMAIL,
    subject: emailSubject(type, order),
    body: emailBody(type, order, detail),
    type,
    at: new Date().toISOString(),
  };
}

function pushHistory(order, event, by, detail = "") {
  return {
    ...order,
    history: [
      ...order.history,
      { at: new Date().toISOString(), event, by, detail },
    ],
  };
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(REMOTE ? createRemoteState : hydrateState);
  // Con Supabase la app espera a saber si hay una sesión abierta.
  const [ready, setReady] = useState(!REMOTE);
  const [syncError, setSyncError] = useState("");
  const [saving, setSaving] = useState(0);
  // Último estado confirmado por Supabase; los cambios se calculan contra él.
  const syncedRef = useRef(null);
  const queueRef = useRef(Promise.resolve());
  const loadedForRef = useRef(null);
  const lastLoadRef = useRef(0);

  useEffect(() => {
    try {
      if (REMOTE) {
        const { lang, cart, draftRange } = state;
        localStorage.setItem(PREFS_KEY, JSON.stringify({ lang, cart, draftRange }));
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // El prototipo puede seguir funcionando aunque el navegador bloquee localStorage.
    }
  }, [state]);

  // Reemplaza los datos locales por los de Supabase.
  const applyRemote = useCallback((userId, data) => {
    loadedForRef.current = userId;
    lastLoadRef.current = Date.now();
    syncedRef.current = { users: data.users, resources: data.resources, orders: data.orders, emails: data.emails };
    setState((prev) => {
      const me = data.users.find((user) => user.id === userId);
      const isAdmin = me?.role === "admin";
      const sameUser = prev.session.userId === userId;
      // Bodega entra al panel; si ya estaba viendo la vista de estudiante, se mantiene.
      const view = isAdmin ? (sameUser ? prev.session.view : "admin") : "student";
      return {
        ...prev,
        ...data,
        session: { userId, view, returnUserId: userId, adminId: isAdmin ? userId : null },
      };
    });
  }, []);

  const reload = useCallback(async () => {
    const userId = loadedForRef.current;
    if (!REMOTE || !userId) return { ok: false };
    // Espera a que terminen las escrituras pendientes para no perderlas.
    await queueRef.current;
    try {
      const data = await loadRemoteData(userId);
      if (loadedForRef.current === userId) applyRemote(userId, data);
      return { ok: true };
    } catch (error) {
      setSyncError(error.message || "No se pudo cargar la información.");
      return { ok: false };
    }
  }, [applyRemote]);

  // Sesión de Supabase Auth: carga los datos al entrar y los borra al salir.
  useEffect(() => {
    if (!REMOTE) return undefined;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const userId = session?.user?.id || null;
      if (!userId) {
        loadedForRef.current = null;
        syncedRef.current = null;
        setState(clearRemoteData);
        // Un aviso de la sesión anterior (p. ej. un inicio fallido) ya no aplica.
        setSyncError("");
        setReady(true);
        return;
      }
      if (userId === loadedForRef.current) return;
      loadedForRef.current = userId;
      // Supabase recomienda no llamar a la API dentro de este callback. La
      // carga termina aunque el efecto se desmonte (React StrictMode lo monta
      // dos veces y la segunda suscripción no vuelve a cargar).
      window.setTimeout(async () => {
        try {
          const remoteData = await loadRemoteData(userId);
          if (loadedForRef.current === userId) applyRemote(userId, remoteData);
        } catch (error) {
          if (loadedForRef.current !== userId) return;
          loadedForRef.current = null;
          setSyncError(error.message || "No se pudo cargar la información.");
          if (error.code === "no-profile") await supabase.auth.signOut({ scope: "local" });
        } finally {
          setReady(true);
        }
      }, 0);
    });
    return () => data.subscription.unsubscribe();
  }, [applyRemote]);

  // Al volver a la pestaña se traen solicitudes nuevas (máximo cada 30 s).
  useEffect(() => {
    if (!REMOTE) return undefined;
    function onVisible() {
      if (document.visibilityState === "visible" && Date.now() - lastLoadRef.current > 30000) reload();
    }
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [reload]);

  // Envía a Supabase lo que cambió desde la última versión confirmada.
  useEffect(() => {
    if (!REMOTE || !syncedRef.current) return;
    const next = { users: state.users, resources: state.resources, orders: state.orders, emails: state.emails };
    const changes = diffState(syncedRef.current, next);
    syncedRef.current = next;
    if (!changes.length) return;
    setSaving((count) => count + 1);
    queueRef.current = queueRef.current
      .then(() => pushChanges(changes))
      .then(() => setSyncError(""))
      .catch(async (error) => {
        setSyncError(error.message || "No se pudo guardar el cambio.");
        // Vuelve al estado real de la base de datos.
        const userId = loadedForRef.current;
        if (!userId) return;
        try {
          applyRemote(userId, await loadRemoteData(userId));
        } catch {
          // Se mantiene el mensaje de error original.
        }
      })
      .finally(() => setSaving((count) => count - 1));
  }, [state.users, state.resources, state.orders, state.emails, applyRemote]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setState((prev) => {
        if (!prev.cart.items.length || !prev.cart.updatedAt) return prev;
        const age = Date.now() - new Date(prev.cart.updatedAt).getTime();
        if (age <= MAX_CART_AGE_MS) return prev;
        return {
          ...prev,
          cart: { items: [], note: "", updatedAt: null },
          lastCartExpired: true,
        };
      });
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const currentUser = useMemo(
    () => state.users.find((user) => user.id === state.session.userId) || null,
    [state.users, state.session.userId]
  );

  const isAdminView = state.session.view === "admin" && currentUser?.role === "admin";

  // Reservas que bloquean disponibilidad: las visibles más las de otras
  // personas que Supabase entrega sin datos personales.
  const availabilityOrders = useMemo(
    () => (state.busy?.length ? [...state.orders, ...state.busy] : state.orders),
    [state.orders, state.busy]
  );

  // Mantiene sincronizado el catálogo resoluble por id con las ediciones del
  // panel (nuevas unidades, estados, recursos agregados).
  setRuntimeResources(state.resources);

  // Inicio de sesión con Supabase Auth (contraseña real de cada cuenta).
  const remoteLogin = useCallback(
    async ({ email, password }) => {
      const normalized = (email || "").trim().toLowerCase();
      if (!EMAIL_PATTERN.test(normalized)) return { ok: false, error: "email" };
      if (!password) return { ok: false, error: "password" };
      const { data, error } = await supabase.auth.signInWithPassword({ email: normalized, password });
      if (error) {
        if (/invalid login credentials/i.test(error.message)) return { ok: false, error: "credentials" };
        if (/email not confirmed/i.test(error.message)) return { ok: false, error: "unconfirmed" };
        return { ok: false, error: "network" };
      }
      const userId = data.user.id;
      // Evita que el aviso de inicio de sesión cargue los datos dos veces.
      loadedForRef.current = userId;
      try {
        const remoteData = await loadRemoteData(userId);
        applyRemote(userId, remoteData);
        setReady(true);
        return { ok: true, user: remoteData.users.find((user) => user.id === userId) };
      } catch (loadError) {
        loadedForRef.current = null;
        await supabase.auth.signOut({ scope: "local" });
        return { ok: false, error: loadError.code === "no-profile" ? "no-profile" : "network" };
      }
    },
    [applyRemote]
  );

  const localLogin = useCallback(
    ({ email, password, view = "student" }) => {
      const normalized = (email || "").trim().toLowerCase();
      if (!EMAIL_PATTERN.test(normalized)) {
        return { ok: false, error: "email" };
      }
      if (!password) return { ok: false, error: "password" };
      const user = state.users.find((candidate) => candidate.email.toLowerCase() === normalized);
      if (!user) return { ok: false, error: "not-found" };
      // Prototipo: todas las cuentas comparten la contraseña de demostración.
      if (password !== DEMO_PASSWORD) return { ok: false, error: "password" };
      if (view === "admin" && user.role !== "admin") return { ok: false, error: "not-admin" };
      const nextView = user.role === "admin" ? "admin" : "student";
      setState((prev) => ({
        ...prev,
        session: {
          userId: user.id,
          view: nextView,
          returnUserId: nextView === "admin" ? prev.session.userId || "u-ricardo" : user.id,
          // Solo una sesión iniciada por un administrador puede alternar vistas.
          adminId: user.role === "admin" ? user.id : null,
        },
      }));
      return { ok: true, user };
    },
    [state.users]
  );

  const login = REMOTE ? remoteLogin : localLogin;

  const demoLogin = useCallback(
    (role = "student") => {
      if (REMOTE) return { ok: false, error: "remote" };
      const email =
        role === "admin" ? "bodega@usfq.edu.ec" : "rquezada@estud.usfq.edu.ec";
      return localLogin({ email, password: DEMO_PASSWORD, view: role });
    },
    [localLogin]
  );

  const logout = useCallback(() => {
    if (REMOTE) {
      // Se limpia de inmediato para que la pantalla de acceso no vea una
      // sesión vieja mientras Supabase cierra la sesión. "local" cierra solo
      // este navegador: el valor por defecto ("global") cerraría la misma
      // cuenta en todos los dispositivos donde esté abierta.
      loadedForRef.current = null;
      syncedRef.current = null;
      setState(clearRemoteData);
      supabase.auth.signOut({ scope: "local" });
      return;
    }
    setState((prev) => ({
      ...prev,
      session: { userId: null, view: "student", returnUserId: "u-ricardo", adminId: null },
    }));
  }, []);

  const switchView = useCallback(
    (view) => {
      setState((prev) => {
        const adminId = prev.session.adminId;
        const admin = adminId ? prev.users.find((user) => user.id === adminId && user.role === "admin") : null;
        // Un estudiante no puede entrar al panel: solo vuelve quien inició sesión como administrador.
        if (!admin) return prev;
        if (view === "admin") {
          return {
            ...prev,
            session: {
              userId: admin.id,
              view: "admin",
              returnUserId: prev.session.returnUserId || "u-ricardo",
              adminId,
            },
          };
        }
        // Con Supabase bodega ve la vista de estudiante con su propia cuenta.
        const studentId = REMOTE ? admin.id : prev.session.returnUserId || "u-ricardo";
        return {
          ...prev,
          session: { userId: studentId, view: "student", returnUserId: studentId, adminId },
        };
      });
    },
    []
  );

  const setLang = useCallback((lang) => {
    setState((prev) => ({ ...prev, lang }));
  }, []);

  const setDraftRange = useCallback((range) => {
    setState((prev) => ({ ...prev, draftRange: { ...prev.draftRange, ...range } }));
  }, []);

  const addToCart = useCallback(
    (resourceId, unitId) => {
      const resource = getResource(resourceId);
      const unit = getUnit(resourceId, unitId);
      if (!resource || !unit) return { ok: false, error: "missing" };
      const range = state.draftRange;
      const validation = validateRange(range, state.lang);
      if (!validation.valid) return { ok: false, error: "range" };
      const availability = getUnitAvailability(resource, unit, validation, availabilityOrders);
      if (!availability.available) return { ok: false, error: availability.reason };
      if (state.cart.items.some((item) => item.unitId === unitId)) {
        return { ok: false, error: "duplicate" };
      }
      const item = {
        id: uniqueId("cart"),
        resourceId,
        unitId,
        name: resource.name,
        unitLabel: unit.label,
        kind: resource.kind,
        addedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        cart: {
          ...prev.cart,
          items: [...prev.cart.items, item],
          updatedAt: new Date().toISOString(),
        },
      }));
      return { ok: true, item };
    },
    [availabilityOrders, state.cart.items, state.draftRange, state.lang]
  );

  const removeCartItem = useCallback((itemId) => {
    setState((prev) => ({
      ...prev,
      cart: {
        ...prev.cart,
        items: prev.cart.items.filter((item) => item.id !== itemId),
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const setCartNote = useCallback((note) => {
    setState((prev) => ({
      ...prev,
      cart: { ...prev.cart, note: note.slice(0, 500), updatedAt: new Date().toISOString() },
    }));
  }, []);

  const clearCart = useCallback(() => {
    setState((prev) => ({
      ...prev,
      cart: { items: [], note: "", updatedAt: null },
    }));
  }, []);

  const clearCartExpiredFlag = useCallback(() => {
    setState((prev) => ({ ...prev, lastCartExpired: false }));
  }, []);

  // Devuelve una promesa: con Supabase el número de solicitud lo asigna la
  // base de datos y la orden se guarda antes de confirmar al estudiante.
  const submitRequest = useCallback(async () => {
    if (!currentUser) return { ok: false, error: "auth" };
    if (currentUser.blockedUntil && currentUser.blockedUntil >= todayISO()) {
      return { ok: false, error: "blocked" };
    }
    if (!state.cart.items.length) return { ok: false, error: "empty" };
    const validation = validateRange(state.draftRange, state.lang);
    if (!validation.valid) return { ok: false, error: "range" };
    const unavailable = [];
    for (const item of state.cart.items) {
      const resource = getResource(item.resourceId);
      const unit = getUnit(item.resourceId, item.unitId);
      if (!resource || !unit) {
        unavailable.push(item);
        continue;
      }
      const availability = getUnitAvailability(resource, unit, validation, availabilityOrders);
      if (!availability.available) unavailable.push({ ...item, reason: availability.reason });
    }
    if (unavailable.length) return { ok: false, error: "unavailable", items: unavailable };

    let orderId = `RES-${String(state.nextOrderNumber).padStart(4, "0")}`;
    if (REMOTE) {
      try {
        orderId = await nextOrderId();
      } catch {
        return { ok: false, error: "network" };
      }
    }
    const order = {
      id: orderId,
      userId: currentUser.id,
      status: "pending",
      fromDate: state.draftRange.fromDate,
      fromTime: state.draftRange.fromTime,
      toDate: state.draftRange.toDate,
      toTime: state.draftRange.toTime,
      items: state.cart.items.map((item) => ({
        id: uniqueId("item"),
        resourceId: item.resourceId,
        unitId: item.unitId,
        name: item.name,
        unitLabel: item.unitLabel,
        kind: item.kind,
      })),
      note: state.cart.note,
      createdAt: new Date().toISOString(),
      history: [
        {
          at: new Date().toISOString(),
          event: "created",
          by: currentUser.name,
          detail: "",
        },
      ],
      rejectionReason: "",
      cancellationReason: "",
    };
    const email = buildEmail("created", order, currentUser);

    if (REMOTE) {
      // Se guarda primero: si la base de datos la rechaza (cuenta bloqueada,
      // recurso solo para profesores…), el carrito queda intacto.
      try {
        await queueRef.current;
        await pushChanges([
          { table: "orders", op: "insert", row: orderToRow(order) },
          { table: "notifications", op: "insert", row: emailToRow(email) },
        ]);
      } catch (error) {
        return { ok: false, error: "server", message: error.message };
      }
      if (syncedRef.current) {
        syncedRef.current = {
          ...syncedRef.current,
          orders: [order, ...syncedRef.current.orders],
          emails: [email, ...syncedRef.current.emails],
        };
      }
    }

    setState((prev) => ({
      ...prev,
      orders: [order, ...prev.orders],
      cart: { items: [], note: "", updatedAt: null },
      nextOrderNumber: REMOTE ? prev.nextOrderNumber : prev.nextOrderNumber + 1,
      emails: [email, ...prev.emails].slice(0, 60),
    }));
    return { ok: true, order };
  }, [availabilityOrders, currentUser, state.cart, state.draftRange, state.lang, state.nextOrderNumber]);

  const cancelOrder = useCallback(
    (orderId) => {
      const order = state.orders.find((candidate) => candidate.id === orderId);
      if (!order || !currentUser) return { ok: false, error: "missing" };
      if (order.userId !== currentUser.id) return { ok: false, error: "permission" };
      if (!["pending", "approved"].includes(order.status)) {
        return { ok: false, error: "status" };
      }
      const range = getOrderRange(order);
      if (!range) return { ok: false, error: "range" };
      if (range.start.getTime() - Date.now() < 60 * 60 * 1000) {
        return { ok: false, error: "too-late" };
      }
      const updated = {
        ...pushHistory(order, "cancelled", currentUser.name, "Cancelada por el usuario"),
        status: "cancelled",
        cancellationReason: "Cancelada por el usuario",
      };
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((candidate) => (candidate.id === orderId ? updated : candidate)),
        // Confirmación al solicitante y aviso a bodega (regla 10 del PRD).
        emails: [
          buildEmail("cancelled_notice", updated, null),
          buildEmail("cancelled", updated, currentUser),
          ...prev.emails,
        ].slice(0, 60),
      }));
      return { ok: true, order: updated };
    },
    [currentUser, state.orders]
  );

  const adminName = currentUser?.name || "Bodega COCOA";

  const approveOrder = useCallback(
    (orderId) => {
      const order = state.orders.find((candidate) => candidate.id === orderId);
      if (!order) return { ok: false, error: "missing" };
      if (order.status !== "pending") return { ok: false, error: "status" };
      if (!order.items.length) return { ok: false, error: "empty" };
      if (isApprovalExpired(order)) return { ok: false, error: "expired" };
      const conflicts = findApprovalConflicts(order, state.orders, state.resources);
      if (conflicts.length) return { ok: false, error: "conflict", conflicts };
      const requester = state.users.find((user) => user.id === order.userId);
      const updated = {
        ...pushHistory(order, "approved", adminName),
        status: "approved",
      };
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((candidate) => (candidate.id === orderId ? updated : candidate)),
        emails: [buildEmail("approved", updated, requester), ...prev.emails].slice(0, 60),
      }));
      return { ok: true, order: updated, requester };
    },
    [adminName, state.orders, state.resources, state.users]
  );

  const rejectOrder = useCallback(
    (orderId, reason) => {
      const order = state.orders.find((candidate) => candidate.id === orderId);
      if (!order) return { ok: false, error: "missing" };
      if (order.status !== "pending") return { ok: false, error: "status" };
      if (!reason?.trim()) return { ok: false, error: "reason" };
      const requester = state.users.find((user) => user.id === order.userId);
      const updated = {
        ...pushHistory(order, "rejected", adminName, reason.trim()),
        status: "rejected",
        rejectionReason: reason.trim(),
      };
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((candidate) => (candidate.id === orderId ? updated : candidate)),
        emails: [buildEmail("rejected", updated, requester, reason.trim()), ...prev.emails].slice(0, 60),
      }));
      return { ok: true, order: updated, requester };
    },
    [adminName, state.orders, state.users]
  );

  const setOrderStatus = useCallback(
    (orderId, status, reason = "") => {
      const order = state.orders.find((candidate) => candidate.id === orderId);
      if (!order) return { ok: false, error: "missing" };
      // Una orden En curso tiene el equipo fuera: solo puede cerrarse con la devolución.
      const allowed = {
        approved: ["in_progress", "cancelled"],
        in_progress: ["returned"],
        pending: ["cancelled"],
      };
      if (!allowed[order.status]?.includes(status)) return { ok: false, error: "status" };
      const cancelReason = reason.trim();
      if (status === "cancelled" && !cancelReason) return { ok: false, error: "reason" };
      const event = status === "in_progress" ? "in_progress" : status === "returned" ? "returned" : "cancelled";
      const requester = state.users.find((user) => user.id === order.userId);
      const updated = {
        ...pushHistory(order, event, adminName, status === "cancelled" ? cancelReason : ""),
        status,
        cancellationReason: status === "cancelled" ? cancelReason : order.cancellationReason,
      };
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((candidate) => (candidate.id === orderId ? updated : candidate)),
        emails: [buildEmail(event, updated, requester, cancelReason), ...prev.emails].slice(0, 60),
      }));
      return { ok: true, order: updated };
    },
    [adminName, state.orders, state.users]
  );

  const noPickupOrder = useCallback(
    (orderId) => {
      const order = state.orders.find((candidate) => candidate.id === orderId);
      if (!order) return { ok: false, error: "missing" };
      if (order.status !== "approved") return { ok: false, error: "status" };
      if (!canMarkNoPickup(order)) return { ok: false, error: "too-early" };
      const requester = state.users.find((user) => user.id === order.userId);
      const updated = {
        ...pushHistory(order, "no_pickup", adminName),
        status: "cancelled",
        cancellationReason: "No retirado",
      };
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((candidate) => (candidate.id === orderId ? updated : candidate)),
        emails: [buildEmail("no_pickup", updated, requester), ...prev.emails].slice(0, 60),
      }));
      return { ok: true, order: updated };
    },
    [adminName, state.orders, state.users]
  );

  const registerLate = useCallback(
    (orderId) => {
      const order = state.orders.find((candidate) => candidate.id === orderId);
      if (!order) return { ok: false, error: "missing" };
      if (!canRegisterLate(order)) return { ok: false, error: "status" };
      const requester = state.users.find((user) => user.id === order.userId);
      const incident = {
        id: uniqueId("inc"),
        type: "retraso",
        note: "Devolución fuera de la tolerancia de 30 minutos.",
        at: new Date().toISOString(),
        points: 10,
      };
      const updatedOrder = pushHistory(order, "late", adminName, "Alerta de 30 minutos de retraso");
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((candidate) => (candidate.id === orderId ? updatedOrder : candidate)),
        users: prev.users.map((user) =>
          user.id === order.userId
            ? {
                ...user,
                reliability: Math.max(0, user.reliability - 10),
                incidents: [incident, ...user.incidents],
                blockedUntil: addDaysISO(todayISO(), 14),
              }
            : user
        ),
        emails: [buildEmail("late", updatedOrder, requester), ...prev.emails].slice(0, 60),
      }));
      return { ok: true, order: updatedOrder };
    },
    [adminName, state.orders, state.users]
  );

  // Guarda la orden editada por bodega y avisa al solicitante del cambio.
  const notifyEdit = useCallback(
    (updated, detail) => {
      const requester = state.users.find((user) => user.id === updated.userId);
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((candidate) => (candidate.id === updated.id ? updated : candidate)),
        emails: [buildEmail("edited", updated, requester, detail), ...prev.emails].slice(0, 60),
      }));
    },
    [state.users]
  );

  const removeOrderItem = useCallback(
    (orderId, itemId) => {
      const order = state.orders.find((candidate) => candidate.id === orderId);
      if (!order) return { ok: false, error: "missing" };
      if (order.status !== "pending") return { ok: false, error: "status" };
      const removed = order.items.find((item) => item.id === itemId);
      if (!removed) return { ok: false, error: "item" };
      const detail = `Ítem quitado: ${removed.name.es} ${removed.unitLabel}`;
      const updated = pushHistory(
        { ...order, items: order.items.filter((item) => item.id !== itemId) },
        "edited",
        adminName,
        detail
      );
      notifyEdit(updated, detail);
      return { ok: true, order: updated };
    },
    [adminName, notifyEdit, state.orders]
  );

  const addOrderItem = useCallback(
    (orderId, resourceId, unitId) => {
      const order = state.orders.find((candidate) => candidate.id === orderId);
      if (!order) return { ok: false, error: "missing" };
      if (order.status !== "pending") return { ok: false, error: "status" };
      const resource = state.resources.find((candidate) => candidate.id === resourceId);
      const unit = resource?.units.find((candidate) => candidate.id === unitId);
      if (!resource || !unit) return { ok: false, error: "unit" };
      if (order.items.some((item) => item.unitId === unitId)) {
        return { ok: false, error: "duplicate" };
      }
      const range = getOrderRange(order);
      if (!range) return { ok: false, error: "range" };
      const availability = getUnitAvailability(
        resource,
        unit,
        range,
        state.orders.filter((candidate) => candidate.id !== orderId)
      );
      if (!availability.available) return { ok: false, error: "unavailable", reason: availability.reason };
      const item = {
        id: uniqueId("item"),
        resourceId: resource.id,
        unitId: unit.id,
        name: resource.name,
        unitLabel: unit.label,
        kind: resource.kind,
      };
      const detail = `Ítem agregado: ${resource.name.es} ${unit.label}`;
      const updated = pushHistory(
        { ...order, items: [...order.items, item] },
        "edited",
        adminName,
        detail
      );
      notifyEdit(updated, detail);
      return { ok: true, order: updated, item };
    },
    [adminName, notifyEdit, state.orders, state.resources]
  );

  const reassignOrderItem = useCallback(
    (orderId, itemId, newUnitId) => {
      const order = state.orders.find((candidate) => candidate.id === orderId);
      if (!order) return { ok: false, error: "missing" };
      if (order.status !== "pending") return { ok: false, error: "status" };
      const item = order.items.find((candidate) => candidate.id === itemId);
      if (!item) return { ok: false, error: "item" };
      const resource = state.resources.find((candidate) => candidate.id === item.resourceId);
      const unit = resource?.units.find((candidate) => candidate.id === newUnitId);
      if (!resource || !unit) return { ok: false, error: "unit" };
      const range = getOrderRange(order);
      const availability = getUnitAvailability(resource, unit, range, state.orders.filter((o) => o.id !== orderId));
      if (!availability.available) return { ok: false, error: "unavailable" };
      const detail = `${item.name.es}: unidad ${item.unitLabel} reasignada a ${unit.label}`;
      const updated = pushHistory(
        {
          ...order,
          items: order.items.map((candidate) =>
            candidate.id === itemId
              ? { ...candidate, unitId: unit.id, unitLabel: unit.label }
              : candidate
          ),
        },
        "edited",
        adminName,
        detail
      );
      notifyEdit(updated, detail);
      return { ok: true, order: updated };
    },
    [adminName, notifyEdit, state.orders, state.resources]
  );

  const setUnitStatus = useCallback(
    (resourceId, unitId, status) => {
      const resource = state.resources.find((candidate) => candidate.id === resourceId);
      const unit = resource?.units.find((candidate) => candidate.id === unitId);
      if (!resource || !unit) return { ok: false, error: "missing" };
      if (status !== "available") {
        const reservations = getUnitReservations(resourceId, unitId, state.orders);
        const future = reservations.some((order) => {
          const range = getOrderRange(order);
          return range && range.end.getTime() > Date.now();
        });
        if (future) return { ok: false, error: "active-reservations" };
      }
      setState((prev) => ({
        ...prev,
        resources: prev.resources.map((candidate) =>
          candidate.id === resourceId
            ? {
                ...candidate,
                units: candidate.units.map((u) => (u.id === unitId ? { ...u, status } : u)),
              }
            : candidate
        ),
      }));
      return { ok: true };
    },
    [state.orders, state.resources]
  );

  const addUnit = useCallback(
    (resourceId) => {
      const resource = state.resources.find((candidate) => candidate.id === resourceId);
      if (!resource || resource.kind === "space") return { ok: false, error: "space" };
      const numbers = resource.units
        .map((unit) => Number(unit.label.replace("#", "")))
        .filter((n) => Number.isFinite(n));
      const next = (numbers.length ? Math.max(...numbers) : 0) + 1;
      const unit = {
        id: `${resourceId}-u${String(next).padStart(2, "0")}-${Math.random().toString(36).slice(2, 5)}`,
        label: `#${String(next).padStart(2, "0")}`,
        status: "available",
      };
      setState((prev) => ({
        ...prev,
        resources: prev.resources.map((candidate) =>
          candidate.id === resourceId ? { ...candidate, units: [...candidate.units, unit] } : candidate
        ),
      }));
      return { ok: true, unit };
    },
    [state.resources]
  );

  const addResource = useCallback((payload) => {
    const baseId = slugify(payload.nameEs || "recurso");
    let id = baseId || uniqueId("recurso");
    if (state.resources.some((resource) => resource.id === id)) id = `${id}-${Date.now().toString(36)}`;
    const kind = payload.kind === "space" ? "space" : "equipment";
    const units =
      kind === "space"
        ? [{ id: `${id}-space`, label: "Espacio", status: "available" }]
        : Array.from({ length: Math.max(1, Number(payload.units) || 1) }, (_, index) => ({
            id: `${id}-u${String(index + 1).padStart(2, "0")}`,
            label: `#${String(index + 1).padStart(2, "0")}`,
            status: "available",
          }));
    const resource = {
      id,
      kind,
      categoryKey: payload.categoryKey || (kind === "space" ? "espacios" : "camaras"),
      category: CATEGORIES[payload.categoryKey] || CATEGORIES.camaras,
      name: { es: payload.nameEs, en: payload.nameEn || payload.nameEs },
      description: {
        es: payload.descriptionEs || "",
        en: payload.descriptionEn || payload.descriptionEs || "",
      },
      image: payload.image || null,
      capacity: kind === "space" ? Number(payload.capacity) || null : null,
      location: payload.location || "",
      soloProfesores: Boolean(payload.soloProfesores),
      extendedHours: Boolean(payload.extendedHours),
      popular: false,
      units,
    };
    setState((prev) => ({ ...prev, resources: [resource, ...prev.resources] }));
    return { ok: true, resource };
  }, [state.resources]);

  const updateResource = useCallback((resourceId, payload) => {
    setState((prev) => ({
      ...prev,
      resources: prev.resources.map((resource) =>
        resource.id === resourceId
          ? {
              ...resource,
              name: { es: payload.nameEs ?? resource.name.es, en: payload.nameEn ?? resource.name.en },
              description: {
                es: payload.descriptionEs ?? resource.description.es,
                en: payload.descriptionEn ?? resource.description.en,
              },
              categoryKey: payload.categoryKey ?? resource.categoryKey,
              category: CATEGORIES[payload.categoryKey] || resource.category,
              soloProfesores:
                payload.soloProfesores === undefined
                  ? resource.soloProfesores
                  : Boolean(payload.soloProfesores),
              extendedHours:
                payload.extendedHours === undefined
                  ? resource.extendedHours
                  : Boolean(payload.extendedHours),
              capacity:
                payload.capacity === undefined ? resource.capacity : Number(payload.capacity) || null,
              location: payload.location ?? resource.location,
            }
          : resource
      ),
    }));
    return { ok: true };
  }, []);

  const addUser = useCallback(
    async (payload) => {
      const email = (payload.email || "").trim().toLowerCase();
      if (!/^[^@\s]+@(estud\.usfq\.edu\.ec|usfq\.edu\.ec)$/i.test(email)) {
        return { ok: false, error: "email" };
      }
      if (state.users.some((user) => user.email.toLowerCase() === email)) {
        return { ok: false, error: "duplicate" };
      }
      if (!payload.name?.trim()) return { ok: false, error: "name" };
      const role = payload.role || "student";
      if (REMOTE) {
        // La cuenta de Supabase Auth la crea una Edge Function con la clave
        // de servicio; el navegador nunca la tiene.
        const result = await createAccount({ ...payload, email, name: payload.name.trim(), role });
        if (!result.ok) {
          // La función revisa la sesión en Supabase Auth. Si ya no existe
          // (se cerró en otro lado), se vuelve al inicio de sesión.
          if (result.error === "auth") logout();
          return result;
        }
        if (syncedRef.current) {
          syncedRef.current = { ...syncedRef.current, users: [...syncedRef.current.users, result.user] };
        }
        setState((prev) => ({ ...prev, users: [...prev.users, result.user] }));
        return result;
      }
      const user = {
        id: uniqueId("u"),
        name: payload.name.trim(),
        email,
        role,
        semester: role === "student" ? Number(payload.semester) || 1 : null,
        subjects: role === "student" ? payload.subjects || [] : [],
        usageLevel: payload.usageLevel || "Medio",
        reliability: 100,
        incidents: [],
        blockedUntil: null,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, users: [...prev.users, user] }));
      return { ok: true, user };
    },
    [state.users, logout]
  );

  const updateUser = useCallback(
    (userId, payload) => {
      const email = payload.email?.trim().toLowerCase();
      if (email && !/^[^@\s]+@(estud\.usfq\.edu\.ec|usfq\.edu\.ec)$/i.test(email)) {
        return { ok: false, error: "email" };
      }
      if (
        email &&
        state.users.some((user) => user.id !== userId && user.email.toLowerCase() === email)
      ) {
        return { ok: false, error: "duplicate" };
      }
      setState((prev) => ({
        ...prev,
        users: prev.users.map((user) =>
          user.id === userId
            ? {
                ...user,
                name: payload.name ?? user.name,
                email: email ?? user.email,
                role: payload.role ?? user.role,
                semester:
                  (payload.role ?? user.role) === "student"
                    ? Number(payload.semester ?? user.semester) || 1
                    : null,
                subjects: payload.subjects ?? user.subjects,
                usageLevel: payload.usageLevel ?? user.usageLevel,
              }
            : user
        ),
      }));
      return { ok: true };
    },
    [state.users]
  );

  const addIncident = useCallback((userId, { type, note, points = 10 }) => {
    const incident = {
      id: uniqueId("inc"),
      type,
      note: note?.trim() || "",
      at: new Date().toISOString(),
      points,
    };
    setState((prev) => ({
      ...prev,
      users: prev.users.map((user) =>
        user.id === userId
          ? {
              ...user,
              reliability: Math.max(0, user.reliability - points),
              incidents: [incident, ...user.incidents],
            }
          : user
      ),
    }));
    return { ok: true, incident };
  }, []);

  const blockUser = useCallback(
    (userId, days = 14) => {
      const user = state.users.find((candidate) => candidate.id === userId);
      if (!user) return { ok: false, error: "missing" };
      if (user.role === "admin") return { ok: false, error: "admin" };
      const until = addDaysISO(todayISO(), days);
      setState((prev) => ({
        ...prev,
        users: prev.users.map((candidate) =>
          candidate.id === userId ? { ...candidate, blockedUntil: until } : candidate
        ),
      }));
      return { ok: true, until };
    },
    [state.users]
  );

  const unblockUser = useCallback((userId) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((user) =>
        user.id === userId ? { ...user, blockedUntil: null } : user
      ),
    }));
    return { ok: true };
  }, []);

  const resetDemo = useCallback(() => {
    // Con Supabase los datos son reales: no hay restablecimiento.
    if (REMOTE) return { ok: false, error: "remote" };
    const seed = createSeedState();
    setState(seed);
    return { ok: true };
  }, []);

  const value = {
    state,
    currentUser,
    isAdminView,
    remote: REMOTE,
    ready,
    saving: saving > 0,
    syncError,
    clearSyncError: () => setSyncError(""),
    reload,
    availabilityOrders,
    login,
    demoLogin,
    logout,
    switchView,
    setLang,
    setDraftRange,
    addToCart,
    removeCartItem,
    setCartNote,
    clearCart,
    clearCartExpiredFlag,
    submitRequest,
    cancelOrder,
    approveOrder,
    rejectOrder,
    setOrderStatus,
    noPickupOrder,
    registerLate,
    removeOrderItem,
    addOrderItem,
    reassignOrderItem,
    setUnitStatus,
    addUnit,
    addResource,
    updateResource,
    addUser,
    updateUser,
    addIncident,
    blockUser,
    unblockUser,
    resetDemo,
    // utilidades expuestas para las pantallas
    getUnitAvailability,
    getUnitReservations,
    isBlockingOrder,
    orderHasUnit,
    parseDateTime,
    nextBusinessDay,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore debe usarse dentro de StoreProvider");
  return context;
}
