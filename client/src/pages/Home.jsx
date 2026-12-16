import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../lib/store";
import { useI18n } from "../lib/useI18n";
import { pick } from "../data/catalog";
import { validateRange, todayISO } from "../lib/dates";
import { getResourceAvailability, getResourceCurrentState } from "../lib/availability";
import AvailabilityBar from "../components/AvailabilityBar";
import Icon from "../components/Icon";
import { ResourceImage } from "../components/ui";

const TILES = [
  { key: "kits", label: "Kits de producción", icon: "box", filter: "all", scope: "kits" },
  { key: "spaces", label: "Espacios físicos", icon: "space", filter: "spaces", scope: "catalog" },
  { key: "cameras", label: "Cámaras", icon: "camera", filter: "cameras", scope: "all" },
  { key: "audio", label: "Audio", icon: "mic", filter: "audio", scope: "all" },
];

function TileIcon({ type }) {
  if (type === "spaces") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true" fill="none">
        <path d="M12 54V20l20-10 20 10v34M7 54h50M24 54V36h16v18" stroke="currentColor" strokeLinejoin="round" strokeWidth="2.5" />
        <path d="M20 25h5m14 0h5" stroke="currentColor" strokeLinecap="round" strokeWidth="2.5" />
      </svg>
    );
  }
  if (type === "cameras") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true" fill="none">
        <path d="M11 22h11l4-7h13l4 7h10a4 4 0 0 1 4 4v24H7V26a4 4 0 0 1 4-4Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2.5" />
        <circle cx="32" cy="36" r="10" stroke="currentColor" strokeWidth="2.5" />
      </svg>
    );
  }
  if (type === "audio") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true" fill="none">
        <rect x="22" y="8" width="20" height="34" rx="10" stroke="currentColor" strokeWidth="2.5" />
        <path d="M15 32v2a17 17 0 0 0 34 0v-2M32 51v7M24 58h16" stroke="currentColor" strokeLinecap="round" strokeWidth="2.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" fill="none">
      <path d="M10 23h44v30H10zM17 23l6-12h18l6 12M21 34h22M21 42h14" stroke="currentColor" strokeLinejoin="round" strokeWidth="2.5" />
      <path d="M42 42h1" stroke="currentColor" strokeLinecap="round" strokeWidth="3" />
    </svg>
  );
}

export default function Home() {
  const { state, availabilityOrders, currentUser, setDraftRange } = useStore();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState(() => ({
    fromDate: state.draftRange.fromDate || todayISO(),
    fromTime: state.draftRange.fromTime || "09:00",
    toDate: state.draftRange.toDate || state.draftRange.fromDate || todayISO(),
    toTime: state.draftRange.toTime || "16:30",
  }));

  const rangeValidation = validateRange(draft, lang);
  const range = rangeValidation.valid ? rangeValidation : null;

  // El horario elegido en el inicio queda guardado para el catálogo y el carrito.
  useEffect(() => {
    if (rangeValidation.valid) setDraftRange(draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.fromDate, draft.fromTime, draft.toDate, draft.toTime, rangeValidation.valid]);

  function handleRange(field, value) {
    setDraft((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "fromDate" && (!prev.toDate || prev.toDate < value)) next.toDate = value;
      if (field === "fromDate" && prev.toDate === prev.fromDate) next.toDate = value;
      return next;
    });
  }

  const resources = useMemo(
    () =>
      state.resources
        .map((resource) => ({
          resource,
          availability: range ? getResourceAvailability(resource, range, availabilityOrders) : null,
          current: getResourceCurrentState(resource, availabilityOrders),
        }))
        .filter(({ resource }) => !resource.units.every((unit) => ["damaged", "lost"].includes(unit.status))),
    [state.resources, availabilityOrders, range]
  );

  const availableCount = resources.filter(({ availability }) => availability?.availableCount).length;

  const popular = useMemo(() => {
    const sorted = [...resources].sort((a, b) => {
      const p = Number(b.resource.popular) - Number(a.resource.popular);
      if (p !== 0) return p;
      return (b.availability?.availableCount || 0) - (a.availability?.availableCount || 0);
    });
    return sorted.slice(0, 3);
  }, [resources]);

  const blocked = currentUser?.blockedUntil && currentUser.blockedUntil >= todayISO();

  function goCatalog(filter, scope = "all") {
    navigate("/catalogo", { state: { filter, scope, search: search.trim() } });
  }

  return (
    <div className="f-page-home">
      {blocked ? (
        <div className="f-container">
          <div className="f-blocked-banner">
            {t("Tu cuenta está bloqueada durante 14 días por un incidente activo. No puedes crear nuevas reservas.")}
          </div>
        </div>
      ) : null}

      <section className="f-hero">
        <div className="f-container f-hero-grid">
          <div>
            <p className="f-eyebrow is-red">{t("Bodega COCOA · Universidad San Francisco de Quito")}</p>
            <h1 className="f-hero-title">
              {t("Reserva equipos y espacios para tu próxima producción")}
            </h1>
            <p className="f-hero-text">
              {t("Encuentra kits listos para rodaje, cámaras, audio y estudios. Consulta disponibilidad antes de enviar tu solicitud.")}
            </p>
            <form
              className="f-search"
              onSubmit={(event) => {
                event.preventDefault();
                goCatalog("all");
              }}
            >
              <label className="sr-only" htmlFor="store-search">{t("Buscar equipos, kits o espacios")}</label>
              <input
                id="store-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("Buscar equipos, kits o espacios")}
              />
              <button type="submit" aria-label={t("Buscar en el catálogo")}>
                <Icon name="search" size={20} />
              </button>
            </form>
            <div className="f-hero-actions">
              <button type="button" className="f-btn f-btn-black" onClick={() => goCatalog("all")}>
                {t("Explorar catálogo")}
              </button>
              <span className="f-hero-count">{t("{n} recursos disponibles ahora", { n: availableCount })}</span>
            </div>
          </div>

          <div className="f-tile-grid">
            {TILES.map((tile) => (
              <button
                key={tile.key}
                type="button"
                className="f-tile"
                onClick={() => goCatalog(tile.filter, tile.scope)}
              >
                <span className="f-tile-icon"><TileIcon type={tile.key} /></span>
                <span className="f-tile-label">{t(tile.label)}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="f-container f-home-dates">
        <AvailabilityBar
          compact
          title={t("Elige tus fechas de retiro y devolución")}
          range={draft}
          errors={rangeValidation.errors}
          onChange={handleRange}
          note={t("Puedes cambiar el horario aquí mismo; se guardará en tu carrito.")}
        />
      </section>

      <section className="f-container f-home-popular">
        <div className="f-section-head">
          <div>
            <p className="f-eyebrow">{t("Selección COCOA")}</p>
            <h2 className="f-h2">{t("Popular para reservar")}</h2>
          </div>
          <button type="button" className="f-btn f-btn-outline f-btn-sm" onClick={() => goCatalog("all")}>
            {t("Ver todo el catálogo")}
          </button>
        </div>

        <div className="f-home-cards">
          {popular.map(({ resource, availability, current }) => {
            const status = availability?.availableCount
              ? "Disponible"
              : current === "maintenance"
                ? "En mantenimiento"
                : "Reservado";
            const available = status === "Disponible";
            return (
              <article className="f-card f-home-card" key={resource.id}>
                <div className="f-home-card-media">
                  <ResourceImage resource={resource} />
                  <span className={`f-status ${available ? "is-available" : status === "Reservado" ? "is-reserved" : "is-pending"}`}>
                    {t(status)}
                  </span>
                </div>
                <div className="f-home-card-body">
                  <h3>{pick(resource.name, lang)}</h3>
                  <p>{pick(resource.description, lang)}</p>
                  <button
                    type="button"
                    className="f-btn f-btn-red f-btn-block"
                    disabled={blocked || !available}
                    onClick={() => navigate(`/catalogo/${resource.id}`)}
                  >
                    <Icon name="cart" size={17} />
                    {available ? t("Ver y reservar") : t("No disponible")}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
