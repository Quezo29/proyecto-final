import React, { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "../lib/store";
import { useI18n } from "../lib/useI18n";
import { pick } from "../data/catalog";
import { formatDate, todayISO, validateRange } from "../lib/dates";
import { getResourceAvailability } from "../lib/availability";
import AvailabilityBar from "../components/AvailabilityBar";
import Icon from "../components/Icon";
import { EmptyState, ResourceImage, useToast } from "../components/ui";

export default function ResourceDetail() {
  const { resourceId } = useParams();
  const { state, currentUser, addToCart, setDraftRange } = useStore();
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const navigate = useNavigate();

  const resource = state.resources.find((candidate) => candidate.id === resourceId);
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [activeImage, setActiveImage] = useState(0);

  const validation = validateRange(state.draftRange, lang);
  const range = validation.valid ? validation : null;

  const availability = useMemo(
    () => (resource && range ? getResourceAvailability(resource, range, state.orders) : null),
    [resource, range, state.orders]
  );

  const gallery = useMemo(() => {
    if (!resource) return [];
    const images = resource.gallery?.length ? resource.gallery : resource.image ? [resource.image] : [];
    return images;
  }, [resource]);

  if (!resource) {
    return (
      <div className="f-container f-empty-page">
        <EmptyState
          icon="box"
          title={t("No encontramos ese recurso.")}
          action={<button type="button" className="f-btn f-btn-red" onClick={() => navigate("/catalogo")}>{t("Volver al catálogo")}</button>}
        />
      </div>
    );
  }

  const facultyBlocked = resource.soloProfesores && currentUser?.role === "student";
  const blocked = currentUser?.blockedUntil && currentUser.blockedUntil >= todayISO();
  const firstAvailable = availability?.available[0];
  // Si al cambiar el horario la unidad elegida queda ocupada, se pasa a la primera libre.
  const selectedStillFree = availability?.units.some(
    (unit) => unit.id === selectedUnit && unit.availability.available
  );
  const chosenUnit = (selectedStillFree ? selectedUnit : firstAvailable?.id) || selectedUnit || "";
  const chosen = availability?.units.find((unit) => unit.id === chosenUnit);
  const availableNow = Boolean(availability?.availableCount) && !facultyBlocked && !blocked;
  const components = resource.components?.[lang] || resource.components?.es || [];

  // Explica por qué no se puede reservar en lugar de un "No disponible" sin contexto.
  const blockedReason = blocked
    ? t("Tu cuenta está bloqueada hasta el {date}. No puedes crear reservas. Contacta a Bodega COCOA.", {
        date: formatDate(currentUser.blockedUntil, lang),
      })
    : facultyBlocked
      ? t("Disponible solo para profesores.")
      : null;

  // Mismo comportamiento que el selector del carrito: el horario es uno solo para toda la solicitud.
  function handleRange(field, value) {
    const current = state.draftRange;
    const next = { ...current, [field]: value };
    if (field === "fromDate" && (!current.toDate || current.toDate < value)) next.toDate = value;
    if (field === "fromDate" && current.toDate === current.fromDate) next.toDate = value;
    setDraftRange(next);
  }

  function handleAdd() {
    if (!availableNow) {
      toast(blockedReason || t("No hay unidades libres para este rango."), "error");
      return;
    }
    if (!chosenUnit) {
      toast(t("Selecciona una unidad."), "error");
      return;
    }
    const result = addToCart(resource.id, chosenUnit);
    if (!result.ok) {
      if (result.error === "duplicate") toast(t("Ya agregaste esa unidad al carrito."), "info");
      else if (result.error === "maintenance") toast(t("Esta unidad está en mantenimiento y no se puede reservar."), "error");
      else toast(t("Esa unidad ya no está disponible para el rango. Elige otra."), "error");
      return;
    }
    // Vuelve al catálogo para seguir armando la solicitud; el carrito queda visible allí.
    toast(t("Agregado al carrito. Puedes seguir agregando ítems."));
    navigate("/catalogo");
  }

  return (
    <div className="f-container f-detail-page">
      <div className="f-detail-grid">
        <div className="f-detail-media">
          <div className="f-detail-main-image">
            {gallery.length ? (
              <img src={gallery[activeImage]} alt={pick(resource.name, lang)} />
            ) : (
              <ResourceImage resource={resource} />
            )}
          </div>
          {gallery.length > 1 ? (
            <div className="f-detail-thumbs">
              {gallery.map((image, index) => (
                <button
                  key={image + index}
                  type="button"
                  className={index === activeImage ? "is-active" : ""}
                  onClick={() => setActiveImage(index)}
                  aria-label={t("Ver imagen {n}", { n: index + 1 })}
                  aria-pressed={index === activeImage}
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="f-detail-info">
          <span className={`f-status ${availableNow ? "is-available" : "is-pending"}`}>
            {availableNow ? t("Disponible") : blocked ? t("Cuenta bloqueada") : t("No disponible")}
          </span>
          <h1>{pick(resource.name, lang)}</h1>
          <p className="f-detail-description">{pick(resource.description, lang)}</p>

          <div className="f-detail-tags">
            <span>{pick(resource.category, lang)}</span>
            {resource.soloProfesores ? <span>{t("Solo profesores")}</span> : null}
            {resource.extendedHours ? <span>{t("Horario extendido hasta 04:00")}</span> : null}
            {resource.capacity ? <span>{t("Capacidad {n} personas", { n: resource.capacity })}</span> : null}
          </div>

          {components.length ? (
            <>
              <h2 className="f-detail-subtitle">{t("Componentes incluidos en el kit")}</h2>
              <ul className="f-detail-components">
                {components.map((component) => (
                  <li key={component}>{component}</li>
                ))}
              </ul>
            </>
          ) : null}

          <div className="f-detail-dates">
            <AvailabilityBar
              compact
              title={t("Fechas de retiro y devolución")}
              range={state.draftRange}
              errors={validation.errors}
              onChange={handleRange}
              note={
                state.cart.items.length
                  ? t("Este horario aplica a todos los ítems de tu carrito.")
                  : undefined
              }
            />
          </div>

          {resource.kind === "equipment" ? (
            <>
              <h2 className="f-detail-subtitle">{t("Selecciona una unidad")}</h2>
              <div className="f-unit-row" role="group" aria-label={t("Unidades")}>
                {availability?.units.map((unit) => {
                  const unitAvailable = unit.availability.available;
                  const selected = chosenUnit === unit.id;
                  return (
                    <button
                      key={unit.id}
                      type="button"
                      className={`f-unit ${selected ? "is-selected" : ""}`}
                      disabled={!unitAvailable}
                      aria-pressed={selected}
                      onClick={() => setSelectedUnit(unit.id)}
                    >
                      {selected ? <Icon name="check" size={15} /> : null}
                      <span className="f-mono">{unit.label}</span>
                      {!unitAvailable ? (
                        <small>
                          {unit.availability.reason === "maintenance"
                            ? t("Mantenimiento")
                            : unit.availability.reason === "hours"
                              ? t("Hasta 17:20")
                              : t("Ocupada")}
                        </small>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="f-space-facts">
              <div><span>{t("Capacidad")}</span><strong>{resource.capacity} {t("personas")}</strong></div>
              <div><span>{t("Ubicación")}</span><strong>{resource.location}</strong></div>
            </div>
          )}

          {blockedReason ? (
            <p className="f-inline-error" role="alert">{blockedReason}</p>
          ) : availability && !availability.availableCount ? (
            <p className="f-inline-error" role="alert">
              {availability.units.some((unit) => unit.availability.reason === "hours")
                ? t("Este recurso solo se devuelve hasta las 17:20. Cambia la hora de devolución.")
                : t("No hay unidades libres para este horario. Prueba con otras fechas.")}
            </p>
          ) : chosen && !chosen.availability.available ? (
            <p className="f-inline-error">
              {chosen.availability.reason === "maintenance"
                ? t("Esta unidad está en mantenimiento y no se puede reservar.")
                : chosen.availability.reason === "hours"
                  ? t("Este recurso solo se devuelve hasta las 17:20. Cambia la hora de devolución.")
                  : resource.kind === "space"
                    ? t("Este espacio ya está reservado en ese horario.")
                    : t("Esta unidad ya está reservada en ese horario. Elige otra.")}
            </p>
          ) : null}

          <button
            type="button"
            className="f-btn f-btn-red f-btn-lg f-btn-block f-detail-add"
            disabled={!availableNow}
            onClick={handleAdd}
          >
            <Icon name="cart" size={18} />
            {t("Agregar al carrito")}
          </button>
        </div>
      </div>
    </div>
  );
}
