import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../lib/store";
import { useI18n } from "../lib/useI18n";
import { pick } from "../data/catalog";
import { formatDate, todayISO, validateRange } from "../lib/dates";
import { getResourceAvailability, getResourceCurrentState } from "../lib/availability";
import AvailabilityBar from "../components/AvailabilityBar";
import Icon from "../components/Icon";
import { EmptyState, ResourceImage } from "../components/ui";

const FILTERS = [
  { key: "all", label: "Todas las categorías" },
  { key: "spaces", label: "Espacios físicos" },
  { key: "cameras", label: "Cámaras" },
  { key: "audio", label: "Audio" },
  { key: "lights", label: "Luces" },
];

const SCOPES = [
  { key: "all", label: "Todo" },
  { key: "kits", label: "Kits de producción" },
  { key: "catalog", label: "Catálogo de equipos y espacios" },
];

function isKit(resource) {
  return /kit/i.test(resource.name?.es || "") || resource.id.includes("kit");
}

function matchesFilter(resource, filter) {
  if (filter === "all") return true;
  if (filter === "spaces") return resource.kind === "space";
  if (filter === "cameras") return resource.categoryKey === "camaras";
  if (filter === "audio") return ["grabadoras", "microfonos"].includes(resource.categoryKey);
  if (filter === "lights") return resource.categoryKey === "luces";
  return true;
}

function matchesScope(resource, scope) {
  if (scope === "kits") return isKit(resource);
  if (scope === "catalog") return !isKit(resource);
  return true;
}

function statusOf(item) {
  // Sin un horario válido no sabemos la disponibilidad: no lo mostramos como reservado.
  if (!item.availability) return { label: "Revisa el horario", cls: "is-pending", available: false };
  if (item.availability.availableCount > 0) return { label: "Disponible", cls: "is-available", available: true };
  if (item.resource.units.length && item.resource.units.every((unit) => unit.status === "maintenance")) {
    return { label: "En mantenimiento", cls: "is-pending", available: false };
  }
  const units = item.availability.units;
  if (units.some((unit) => unit.availability.reason === "hours")) {
    return { label: "Solo hasta 17:20", cls: "is-pending", available: false };
  }
  return { label: "Reservado", cls: "is-reserved", available: false };
}

function ResourceCard({ item, currentUser, accountBlocked, navigate, t, lang }) {
  const status = statusOf(item);
  const facultyBlocked = item.resource.soloProfesores && currentUser?.role === "student";
  const disabled = facultyBlocked || accountBlocked || !status.available;
  const extra = [
    item.resource.soloProfesores ? t("Solo profesores") : null,
    item.resource.extendedHours ? t("Horario extendido hasta 04:00") : null,
  ].filter(Boolean).join(" · ");

  return (
    <article className={`f-resource-card ${disabled ? "is-disabled" : ""}`}>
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
          {accountBlocked
            ? t("Cuenta bloqueada")
            : facultyBlocked
              ? t("Solo profesores")
              : status.available
                ? t("Ver y reservar")
                : t("No disponible")}
        </button>
      </div>
    </article>
  );
}

export default function Catalog() {
  const { state, availabilityOrders, currentUser, setDraftRange } = useStore();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const initial = location.state || {};
  const [scope, setScope] = useState(initial.scope || "all");
  const [filter, setFilter] = useState(initial.filter || "all");
  const [search, setSearch] = useState(initial.search || "");
  const [draft, setDraft] = useState(() => ({
    fromDate: state.draftRange.fromDate || todayISO(),
    fromTime: state.draftRange.fromTime || "09:00",
    toDate: state.draftRange.toDate || state.draftRange.fromDate || todayISO(),
    toTime: state.draftRange.toTime || "16:30",
  }));

  useEffect(() => {
    if (initial.scope) setScope(initial.scope);
    if (initial.filter) setFilter(initial.filter);
    if (initial.search !== undefined) setSearch(initial.search);
  }, [initial.scope, initial.filter, initial.search]);

  const validation = validateRange(draft, lang);
  const range = validation.valid ? validation : null;
  const accountBlocked = Boolean(currentUser?.blockedUntil && currentUser.blockedUntil >= todayISO());

  useEffect(() => {
    if (validation.valid) setDraftRange(draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.fromDate, draft.fromTime, draft.toDate, draft.toTime, validation.valid]);

  const resources = useMemo(() => {
    const term = search.trim().toLowerCase();
    return state.resources
      .map((resource) => ({
        resource,
        availability: range ? getResourceAvailability(resource, range, availabilityOrders) : null,
        current: getResourceCurrentState(resource, availabilityOrders),
      }))
      .filter(({ resource }) => !resource.units.every((unit) => ["damaged", "lost"].includes(unit.status)))
      .filter(({ resource }) => matchesScope(resource, scope))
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
  }, [state.resources, availabilityOrders, range, scope, filter, search]);

  const kits = useMemo(() => resources.filter((item) => isKit(item.resource)), [resources]);
  const catalogItems = useMemo(() => resources.filter((item) => !isKit(item.resource)), [resources]);
  const grouped = scope === "all" && filter === "all";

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

  return (
    <div className="f-container f-catalog-page">
      <div className="f-catalog-layout">
        <main className="f-catalog-main">
          {accountBlocked ? (
            <div className="f-blocked-banner" role="alert">
              {t("Tu cuenta está bloqueada hasta el {date}. Puedes ver el catálogo, pero no crear reservas. Contacta a Bodega COCOA.", {
                date: formatDate(currentUser.blockedUntil, lang),
              })}
            </div>
          ) : null}
          <AvailabilityBar
            range={draft}
            errors={validation.errors}
            onChange={handleRange}
            title={t("Disponibilidad primero")}
          />

          <div className="f-scope-tabs" role="tablist" aria-label={t("Tipo de recurso")}>
            {SCOPES.map((entry) => (
              <button
                key={entry.key}
                type="button"
                role="tab"
                aria-selected={scope === entry.key}
                className={`f-scope-tab${scope === entry.key ? " is-active" : ""}`}
                onClick={() => setScope(entry.key)}
              >
                {t(entry.label)}
              </button>
            ))}
          </div>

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
            grouped ? (
              <div className="f-catalog-groups">
                {kits.length ? (
                  <section aria-label={t("Kits de producción")}>
                    <header className="f-group-head">
                      <h2>{t("Kits de producción")}</h2>
                      <span>{t("{n} recursos", { n: kits.length })}</span>
                    </header>
                    <div className="f-resource-grid">
                      {kits.map((item) => (
                        <ResourceCard
                          key={item.resource.id}
                          item={item}
                          currentUser={currentUser}
                          accountBlocked={accountBlocked}
                          navigate={navigate}
                          t={t}
                          lang={lang}
                        />
                      ))}
                    </div>
                  </section>
                ) : null}
                {catalogItems.length ? (
                  <section aria-label={t("Catálogo de equipos y espacios")}>
                    <header className="f-group-head">
                      <h2>{t("Catálogo de equipos y espacios")}</h2>
                      <span>{t("{n} recursos", { n: catalogItems.length })}</span>
                    </header>
                    <div className="f-resource-grid">
                      {catalogItems.map((item) => (
                        <ResourceCard
                          key={item.resource.id}
                          item={item}
                          currentUser={currentUser}
                          accountBlocked={accountBlocked}
                          navigate={navigate}
                          t={t}
                          lang={lang}
                        />
                      ))}
                    </div>
                  </section>
                ) : null}
              </div>
            ) : (
              <section className="f-resource-grid" aria-label={t("Recursos disponibles")}>
                {resources.map((item) => (
                  <ResourceCard
                    key={item.resource.id}
                    item={item}
                    currentUser={currentUser}
                    accountBlocked={accountBlocked}
                    navigate={navigate}
                    t={t}
                    lang={lang}
                  />
                ))}
              </section>
            )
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
                    setScope("all");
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
