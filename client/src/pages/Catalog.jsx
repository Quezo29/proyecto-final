import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../lib/store";
import { useI18n } from "../lib/useI18n";
import { pick } from "../data/catalog";
import {
  PICKUP_TIMES,
  RETURN_TIMES,
  formatDate,
  formatTimeRange,
  todayISO,
  validateRange,
} from "../lib/dates";
import { getResourceAvailability, getResourceCurrentState } from "../lib/availability";
import Icon from "../components/Icon";
import { EmptyState, ResourceImage, useToast } from "../components/ui";

const FILTERS = [
  { key: "all", label: "Todos" },
  { key: "kits", label: "Kits" },
  { key: "spaces", label: "Espacios físicos" },
  { key: "cameras", label: "Cámaras" },
  { key: "audio", label: "Audio" },
  { key: "lights", label: "Luces" },
];

function isKit(resource) {
  return /kit/i.test(resource.name?.es || "") || resource.id.includes("kit");
}

function matchesFilter(resource, filter) {
  if (filter === "all") return true;
  if (filter === "kits") return isKit(resource);
  if (filter === "spaces") return resource.kind === "space";
  if (filter === "cameras") return resource.categoryKey === "camaras";
  if (filter === "audio") return ["grabadoras", "microfonos"].includes(resource.categoryKey);
  if (filter === "lights") return resource.categoryKey === "luces";
  return true;
}

function AvailabilityBar({ range, errors, onChange }) {
  const { t, lang } = useI18n();
  return (
    <section className="f-avail">
      <h1 className="f-h1">{t("Disponibilidad primero")}</h1>
      <div className="f-avail-fields">
        <label className="f-avail-date">
          <span className="sr-only">{t("Fecha de retiro")}</span>
          <Icon name="calendar" size={18} />
          <input
            type="date"
            min={todayISO()}
            value={range.fromDate}
            onChange={(event) => onChange("fromDate", event.target.value)}
            aria-invalid={Boolean(errors.fromDate)}
          />
        </label>
        <div className="f-avail-times">
          <label>
            <span>{t("Retiro")}</span>
            <select
              value={range.fromTime}
              onChange={(event) => onChange("fromTime", event.target.value)}
              aria-invalid={Boolean(errors.fromTime)}
            >
              {PICKUP_TIMES.map((time) => (
                <option key={time} value={time}>{time}</option>
              ))}
            </select>
          </label>
          <label>
            <span>{t("Devolución")}</span>
            <select
              value={range.toTime}
              onChange={(event) => onChange("toTime", event.target.value)}
              aria-invalid={Boolean(errors.toTime)}
            >
              {RETURN_TIMES.map((time) => (
                <option key={time} value={time}>{time}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="f-avail-date">
          <span className="sr-only">{t("Fecha de devolución")}</span>
          <Icon name="calendar" size={18} />
          <input
            type="date"
            min={range.fromDate || todayISO()}
            value={range.toDate}
            onChange={(event) => onChange("toDate", event.target.value)}
            aria-invalid={Boolean(errors.toDate)}
          />
        </label>
      </div>
      <p className="f-avail-note">
        {errors.fromDate || errors.toDate || errors.fromTime || errors.toTime
          ? errors.fromDate || errors.toDate || errors.fromTime || errors.toTime
          : t("Horario bodega: lun–vie 08:30 a 17:20. Incluye 30 min de revisión.")}
      </p>
      <p className="f-avail-range">
        {formatTimeRange(range.fromDate, range.fromTime, range.toDate, range.toTime, lang)}
      </p>
    </section>
  );
}

export default function Catalog() {
  const { state, currentUser, setDraftRange } = useStore();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const initial = location.state || {};
  const [filter, setFilter] = useState(initial.filter || "all");
  const [search, setSearch] = useState(initial.search || "");
  const [draft, setDraft] = useState(() => ({
    fromDate: state.draftRange.fromDate || todayISO(),
    fromTime: state.draftRange.fromTime || "09:00",
    toDate: state.draftRange.toDate || state.draftRange.fromDate || todayISO(),
    toTime: state.draftRange.toTime || "16:30",
  }));

  useEffect(() => {
    if (initial.filter) setFilter(initial.filter);
    if (initial.search !== undefined) setSearch(initial.search);
  }, [initial.filter, initial.search]);

  const validation = validateRange(draft, lang);
  const range = validation.valid ? validation : null;

  useEffect(() => {
    if (validation.valid) setDraftRange(draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.fromDate, draft.fromTime, draft.toDate, draft.toTime, validation.valid]);

  const resources = useMemo(() => {
    const term = search.trim().toLowerCase();
    return state.resources
      .map((resource) => ({
        resource,
        availability: range ? getResourceAvailability(resource, range, state.orders) : null,
        current: getResourceCurrentState(resource, state.orders),
      }))
      .filter(({ resource }) => !resource.units.every((unit) => ["damaged", "lost"].includes(unit.status)))
      .filter(({ resource }) => matchesFilter(resource, filter))
      .filter(({ resource }) => {
        if (!term) return true;
        return [
          resource.name.es,
          resource.name.en,
          resource.description.es,
          resource.description.en,
          resource.category.es,
          resource.category.en,
        ].join(" ").toLowerCase().includes(term);
      });
  }, [state.resources, state.orders, range, filter, search]);

  function handleRange(field, value) {
    setDraft((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "fromDate" && (!prev.toDate || prev.toDate < value)) next.toDate = value;
      if (field === "fromDate" && prev.toDate === prev.fromDate) next.toDate = value;
      return next;
    });
  }

  const cartCount = state.cart.items.length;
  const cartPreview = state.cart.items.slice(-2).reverse();

  function statusOf(item) {
    if (!item.availability) return { label: "Reservado", cls: "is-pending", available: false };
    if (item.availability.availableCount > 0) return { label: "Disponible", cls: "is-available", available: true };
    if (item.resource.units.length && item.resource.units.every((unit) => unit.status === "maintenance")) {
      return { label: "En mantenimiento", cls: "is-pending", available: false };
    }
    return { label: "Reservado", cls: "is-reserved", available: false };
  }

  return (
    <div className="f-container f-catalog-page">
      <div className="f-catalog-layout">
        <main className="f-catalog-main">
          <AvailabilityBar range={draft} errors={validation.errors} onChange={handleRange} />

          <div className="f-catalog-toolbar">
            <nav className="f-chips" aria-label={t("Categorías")}>
              {FILTERS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={filter === item.key ? "f-chip is-active" : "f-chip"}
                  onClick={() => setFilter(item.key)}
                  aria-pressed={filter === item.key}
                >
                  {t(item.label)}
                </button>
              ))}
            </nav>
            <div className="f-catalog-search">
              <Icon name="search" size={17} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("Buscar recurso")}
                aria-label={t("Buscar recurso")}
              />
            </div>
          </div>

          {resources.length ? (
            <section className="f-resource-grid" aria-label={t("Recursos disponibles")}>
              {resources.map((item) => {
                const status = statusOf(item);
                const facultyBlocked = item.resource.soloProfesores && currentUser?.role === "student";
                const disabled = facultyBlocked || !status.available;
                const extra = [
                  item.resource.soloProfesores ? t("Solo profesores") : null,
                  item.resource.extendedHours ? t("Horario extendido hasta 04:00") : null,
                ].filter(Boolean).join(" · ");
                return (
                  <article
                    className={`f-resource-card ${disabled ? "is-disabled" : ""}`}
                    key={item.resource.id}
                  >
                    <button
                      type="button"
                      className="f-resource-media"
                      onClick={() => !disabled && navigate(`/catalogo/${item.resource.id}`)}
                      aria-label={t("Ver y reservar")}
                    >
                      <ResourceImage resource={item.resource} />
                      <span className={`f-status ${status.cls}`}>{t(status.label)}</span>
                    </button>
                    <div className="f-resource-body">
                      <h3>{pick(item.resource.name, lang)}</h3>
                      <p>
                        {pick(item.resource.description, lang)}
                        {extra ? <span className="f-resource-extra"> · {extra}</span> : null}
                      </p>
                      <button
                        type="button"
                        className="f-btn f-btn-red f-btn-block f-btn-sm"
                        disabled={disabled}
                        onClick={() => {
                          if (disabled) return;
                          navigate(`/catalogo/${item.resource.id}`);
                        }}
                      >
                        <Icon name="cart" size={16} />
                        {status.available ? t("Ver y reservar") : t("No disponible")}
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          ) : (
            <EmptyState
              icon="search"
              title={t("No hay recursos disponibles con esos filtros.")}
              text={t("Cambia las fechas o los filtros para ver otras opciones.")}
              action={
                <button
                  type="button"
                  className="f-btn f-btn-outline"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                >
                  {t("Limpiar filtros")}
                </button>
              }
            />
          )}
        </main>

        <aside className="f-catalog-aside" aria-label={t("Carrito actual")}>
          <div className="f-card f-cart-preview">
            <p className="f-eyebrow">{t("Carrito actual")}</p>
            <h2>{t(cartCount === 1 ? "{n} ítem" : "{n} ítems", { n: cartCount })}</h2>
            {cartPreview.length ? (
              <ul>
                {cartPreview.map((item) => (
                  <li key={item.id}>
                    <span>{pick(item.name, lang)}</span>
                    <span className="f-mono">{item.unitLabel}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="f-cart-preview-empty">{t("Tu carrito está vacío")}</p>
            )}
            <p className="f-cart-preview-range">
              {formatDate(draft.fromDate, lang)} · {draft.fromTime}–{draft.toTime}
            </p>
            <button type="button" className="f-btn f-btn-red f-btn-block" onClick={() => navigate("/carrito")}>
              <Icon name="cart" size={18} />
              {t("Ver carrito ({n})", { n: cartCount })}
            </button>
          </div>
        </aside>
      </div>

      {cartCount ? (
        <div className="f-mobile-cart">
          <p>{t(cartCount === 1 ? "{n} ítem" : "{n} ítems", { n: cartCount })} · {draft.fromTime}–{draft.toTime}</p>
          <button type="button" className="f-btn f-btn-red" onClick={() => navigate("/carrito")}>
            <Icon name="cart" size={18} />
            {t("Ver carrito ({n})", { n: cartCount })}
          </button>
        </div>
      ) : null}
    </div>
  );
}
