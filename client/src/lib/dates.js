const ES_DAYS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const ES_MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const EN_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const BUFFER_MINUTES = 30;
export const MAX_CART_AGE_MS = 60 * 60 * 1000;

export function pad2(n) {
  return String(n).padStart(2, "0");
}

export function toISODate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayISO() {
  return toISODate(new Date());
}

export function parseISODate(value) {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function parseDateTime(dateStr, timeStr) {
  const date = parseISODate(dateStr);
  if (!date) return null;
  const [h, m] = (timeStr || "00:00").split(":").map(Number);
  date.setHours(h || 0, m || 0, 0, 0);
  return date;
}

export function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function addDaysISO(dateStr, days) {
  return toISODate(addDays(parseISODate(dateStr), days));
}

export function diffDays(fromISO, toISO) {
  const a = parseISODate(fromISO);
  const b = parseISODate(toISO);
  if (!a || !b) return 0;
  return Math.round((b - a) / 86400000);
}

// Feriados de demostración. El administrador podrá gestionarlos en la entrega final.
export const HOLIDAYS = new Set([
  "2026-12-24",
  "2026-12-25",
  "2026-12-31",
  "2027-01-01",
]);

export function isWeekday(dateStr) {
  const date = parseISODate(dateStr);
  if (!date) return false;
  const day = date.getDay();
  return day !== 0 && day !== 6;
}

export function isHoliday(dateStr) {
  return HOLIDAYS.has(dateStr);
}

export function isBusinessDay(dateStr) {
  return isWeekday(dateStr) && !isHoliday(dateStr);
}

export function nextBusinessDay(offset = 0) {
  let date = new Date();
  date.setHours(12, 0, 0, 0);
  let remaining = Math.max(0, offset);
  while (!isBusinessDay(toISODate(date)) || remaining > 0) {
    if (isBusinessDay(toISODate(date))) {
      if (remaining === 0) break;
      remaining -= 1;
    }
    date = addDays(date, 1);
  }
  return toISODate(date);
}

export function previousBusinessDay(offset = 1) {
  let date = new Date();
  date.setHours(12, 0, 0, 0);
  let remaining = Math.max(1, offset);
  while (remaining > 0) {
    date = addDays(date, -1);
    if (isBusinessDay(toISODate(date))) remaining -= 1;
  }
  return toISODate(date);
}

export function formatDate(dateStr, lang = "es", { withYear = true } = {}) {
  const date = parseISODate(dateStr);
  if (!date) return "—";
  if (lang === "en") {
    const base = `${EN_DAYS[date.getDay()]}, ${EN_MONTHS[date.getMonth()]} ${date.getDate()}`;
    return withYear ? `${base}, ${date.getFullYear()}` : base;
  }
  const base = `${ES_DAYS[date.getDay()]} ${date.getDate()} ${ES_MONTHS[date.getMonth()]}`;
  return withYear ? `${base} ${date.getFullYear()}` : base;
}

export function formatDateLong(dateStr, lang = "es") {
  const date = parseISODate(dateStr);
  if (!date) return "—";
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "es-EC", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatTimeRange(fromISO, fromTime, toISO, toTime, lang = "es") {
  if (!fromISO || !toISO) return "—";
  if (fromISO === toISO) {
    return `${formatDate(fromISO, lang)} · ${fromTime}–${toTime}`;
  }
  return `${formatDate(fromISO, lang)} · ${fromTime} → ${formatDate(toISO, lang)} · ${toTime}`;
}

export function formatDateTime(date, lang = "es") {
  if (!date) return "—";
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "—";
  return `${formatDate(toISODate(d), lang)} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function timeOptions(start, end, stepMinutes = 30, extra = []) {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const startMinutes = sh * 60 + sm;
  const endMinutes = eh * 60 + em;
  const out = [];
  for (let m = startMinutes; m <= endMinutes; m += stepMinutes) {
    out.push(`${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`);
  }
  for (const value of extra) {
    if (!out.includes(value)) out.push(value);
  }
  return out.sort();
}

export const PICKUP_TIMES = timeOptions("08:30", "17:00", 30);
export const RETURN_TIMES = timeOptions("08:30", "17:00", 30, ["17:20"]);
// Equipos fijos con horario extendido: devolución después de las 17:20 y
// hasta las 04:00 (del día siguiente). Se listan en orden cronológico.
export const EXTENDED_RETURN_TIMES = [
  ...timeOptions("17:30", "23:30", 30),
  ...timeOptions("00:00", "04:00", 30),
];
export const PICKUP_TOLERANCE_MINUTES = 30;

const REGULAR_DAY_START = 8 * 60 + 30;
const REGULAR_DAY_END = 17 * 60 + 20;

// Una devolución fuera de 08:30–17:20 solo es válida para equipos con horario extendido.
export function requiresExtendedHours(end) {
  if (!end) return false;
  const minutes = end.getHours() * 60 + end.getMinutes();
  return minutes < REGULAR_DAY_START || minutes > REGULAR_DAY_END;
}

export function minutesBetween(a, b) {
  return Math.round((b.getTime() - a.getTime()) / 60000);
}

export function rangesOverlap(aStart, aEnd, bStart, bEnd, bufferMinutes = BUFFER_MINUTES) {
  const buffer = bufferMinutes * 60000;
  return aStart.getTime() < bEnd.getTime() + buffer && aEnd.getTime() + buffer > bStart.getTime();
}

export function isPast(date) {
  return date.getTime() < Date.now();
}

export function hoursUntil(date) {
  return (date.getTime() - Date.now()) / 3600000;
}

export function rangeFromInputs({ fromDate, fromTime, toDate, toTime }) {
  const start = parseDateTime(fromDate, fromTime);
  const end = parseDateTime(toDate, toTime);
  if (!start || !end) return null;
  return { start, end, fromDate, fromTime, toDate, toTime };
}

export function validateRange({ fromDate, fromTime, toDate, toTime }, lang = "es", now = new Date()) {
  const errors = {};
  if (!fromDate) errors.fromDate = lang === "en" ? "Choose a pickup date." : "Elige una fecha de retiro.";
  if (!toDate) errors.toDate = lang === "en" ? "Choose a return date." : "Elige una fecha de devolución.";
  if (fromDate && !isWeekday(fromDate)) {
    errors.fromDate = lang === "en" ? "Pickups are Monday to Friday." : "Los retiros son de lunes a viernes.";
  } else if (fromDate && isHoliday(fromDate)) {
    errors.fromDate = lang === "en" ? "That date is a holiday." : "Esa fecha es feriado.";
  }
  if (toDate && !isWeekday(toDate)) {
    errors.toDate = lang === "en" ? "Returns are Monday to Friday." : "Las devoluciones son de lunes a viernes.";
  } else if (toDate && isHoliday(toDate)) {
    errors.toDate = lang === "en" ? "That date is a holiday." : "Esa fecha es feriado.";
  }
  if (!PICKUP_TIMES.includes(fromTime)) {
    errors.fromTime = lang === "en" ? "The last pickup is at 17:00." : "El último retiro es a las 17:00.";
  }
  if (!RETURN_TIMES.includes(toTime) && !EXTENDED_RETURN_TIMES.includes(toTime)) {
    errors.toTime = lang === "en" ? "Choose a valid return time." : "Elige una hora de devolución válida.";
  }
  const start = parseDateTime(fromDate, fromTime);
  const end = parseDateTime(toDate, toTime);
  if (start && !errors.fromDate && !errors.fromTime && start.getTime() < now.getTime()) {
    errors.fromTime =
      lang === "en"
        ? "That pickup time has already passed. Choose a later time."
        : "Esa hora de retiro ya pasó. Elige una hora posterior.";
  }
  if (start && end) {
    if (end <= start) {
      errors.toDate = lang === "en" ? "The return must be after the pickup." : "La devolución debe ser posterior al retiro.";
    }
    if (diffDays(fromDate, toDate) > 180) {
      errors.toDate = lang === "en" ? "The maximum duration is one semester." : "La duración máxima es un semestre.";
    }
  }
  return { errors, valid: Object.keys(errors).length === 0, start, end };
}
