import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../lib/store";
import { useI18n } from "../lib/useI18n";
import { getResource, pick } from "../data/catalog";
import { validateRange } from "../lib/dates";
import { getUnitAvailability } from "../lib/availability";
import AvailabilityBar from "../components/AvailabilityBar";
import Icon from "../components/Icon";
import { ConfirmDialog, EmptyState, useToast } from "../components/ui";

export default function Cart() {
  const { state, availabilityOrders, removeCartItem, setCartNote, setDraftRange, submitRequest, clearCartExpiredFlag } = useStore();
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const validation = validateRange(state.draftRange, lang);
  const range = validation.valid ? validation : null;

  function handleRange(field, value) {
    const current = state.draftRange;
    const next = { ...current, [field]: value };
    if (field === "fromDate" && (!current.toDate || current.toDate < value)) next.toDate = value;
    if (field === "fromDate" && current.toDate === current.fromDate) next.toDate = value;
    setDraftRange(next);
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const items = useMemo(
    () =>
      state.cart.items.map((item) => {
        const resource = getResource(item.resourceId);
        const unit = resource?.units.find((candidate) => candidate.id === item.unitId);
        const availability = resource && unit && range ? getUnitAvailability(resource, unit, range, availabilityOrders) : null;
        return { item, resource, unit, availability };
      }),
    [state.cart.items, availabilityOrders, range]
  );

  const invalid = range ? items.filter(({ availability }) => !availability?.available) : [];

  function handleSubmit() {
    setSubmitError("");
    setSubmitting(true);
    window.setTimeout(async () => {
      const result = await submitRequest();
      setSubmitting(false);
      setConfirmSubmit(false);
      if (!result.ok) {
        if (result.error === "unavailable") setSubmitError(t("Uno o más ítems ya no están disponibles. Quítalos o cambia el horario."));
        else if (result.error === "blocked") setSubmitError(t("Tu cuenta está bloqueada. Contacta a Bodega COCOA."));
        else if (result.error === "range") setSubmitError(t("Revisa las fechas y horas."));
        else if (result.error === "server" && result.message) setSubmitError(result.message);
        else if (result.error === "network") setSubmitError(t("No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo."));
        else setSubmitError(t("Ocurrió un error. Inténtalo de nuevo."));
        return;
      }
      toast(t("Solicitud enviada"));
      navigate(`/solicitud/enviada/${result.order.id}`, { replace: true });
    }, 400);
  }

  if (!state.cart.items.length) {
    return (
      <div className="f-container f-empty-page">
        {state.lastCartExpired ? (
          <div className="f-alert is-warning">
            <span>{t("Tu carrito se liberó después de 1 hora de inactividad. Vuelve a agregar los ítems.")}</span>
            <button type="button" onClick={clearCartExpiredFlag}>{t("Cerrar")}</button>
          </div>
        ) : null}
        <EmptyState
          icon="cart"
          title={t("Tu carrito está vacío")}
          text={t("Explora el catálogo para agregar equipos o espacios.")}
          action={<button type="button" className="f-btn f-btn-red" onClick={() => navigate("/catalogo")}>{t("Ir al catálogo")}</button>}
        />
      </div>
    );
  }

  return (
    <div className="f-container f-cart-page">
      <h1 className="f-h1">{t("Tu carrito de reserva")}</h1>
      <div className="f-cart-note">
        <Icon name="info" size={18} />
        {t("Tu carrito se mantiene guardado durante 1 hora.")}
      </div>

      {state.lastCartExpired ? (
        <div className="f-alert is-warning">
          <span>{t("Tu carrito se liberó después de 1 hora de inactividad. Vuelve a agregar los ítems.")}</span>
          <button type="button" onClick={clearCartExpiredFlag}>{t("Cerrar")}</button>
        </div>
      ) : null}

      <section className="f-cart-schedule">
        <AvailabilityBar
          compact
          title={t("Horario de la reserva")}
          range={state.draftRange}
          errors={validation.errors}
          onChange={handleRange}
        />
      </section>

      <div className="f-cart-grid">
        {items.map(({ item, resource, availability }) => (
          <article className={`f-card f-cart-item ${availability?.available ? "" : "is-invalid"}`} key={item.id}>
            <div>
              <h2>{pick(item.name, lang)}</h2>
              <p className="f-mono">{item.unitLabel}</p>
              <p className="f-cart-unit-meta">
                {availability?.available
                  ? t("Disponible")
                  : !range
                    ? t("Revisa el horario.")
                    : availability?.reason === "hours"
                      ? t("Solo se devuelve hasta las 17:20.")
                      : t("Ya no disponible")}
              </p>
            </div>
            <button type="button" className="f-btn f-btn-outline f-btn-sm" onClick={() => setRemoveTarget(item)}>
              {t("Quitar")}
            </button>
          </article>
        ))}
      </div>

      <label className="f-cart-notes">
        <span>{t("Notas o motivo de la reserva")}</span>
        <textarea
          rows={4}
          maxLength={500}
          value={state.cart.note}
          onChange={(event) => setCartNote(event.target.value)}
          placeholder={t("Ej. Proyecto de clase, rodaje, entrevista…")}
        />
        <small>{t("{n}/500 caracteres", { n: state.cart.note.length })}</small>
      </label>

      {submitError ? <div className="f-alert is-danger">{submitError}</div> : null}
      {invalid.length ? (
        <div className="f-alert is-warning">{t("Uno o más ítems ya no están disponibles. Quítalos o cambia el horario.")}</div>
      ) : null}

      <div className="f-cart-submit">
        <p>{t("La orden quedará como Pendiente de aprobación.")}</p>
        <button
          type="button"
          className="f-btn f-btn-red f-btn-lg"
          disabled={Boolean(invalid.length) || !range}
          onClick={() => setConfirmSubmit(true)}
        >
          {t("Confirmar solicitud")}
        </button>
      </div>

      <ConfirmDialog
        open={confirmSubmit}
        onClose={() => setConfirmSubmit(false)}
        onConfirm={handleSubmit}
        title={t("¿Enviar la solicitud?")}
        text={t("La orden quedará Pendiente de aprobación. No retires los ítems hasta recibir el correo de Bodega COCOA.")}
        confirmLabel={t("Sí, enviar")}
        cancelLabel={t("No, revisar")}
        loading={submitting}
      />

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => {
          removeCartItem(removeTarget.id);
          setRemoveTarget(null);
          toast(t("Ítem quitado"), "info");
        }}
        title={t("¿Quitar este ítem?")}
        text={t("El ítem dejará de formar parte de tu solicitud.")}
        confirmLabel={t("Quitar")}
        tone="danger"
      />
    </div>
  );
}
