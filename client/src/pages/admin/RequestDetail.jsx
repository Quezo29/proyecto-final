import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "../../lib/store";
import { useI18n } from "../../lib/useI18n";
import { getResource, pick } from "../../data/catalog";
import { formatDateTime, formatTimeRange } from "../../lib/dates";
import {
  canMarkNoPickup,
  canRegisterLate,
  findApprovalConflicts,
  getOrderRange,
  getUnitAvailability,
  isApprovalExpired,
} from "../../lib/availability";
import Icon from "../../components/Icon";
import {
  Avatar,
  ConfirmDialog,
  InfoCallout,
  Modal,
  ResourceImage,
  ReliabilityBar,
  StatusBadge,
  useToast,
} from "../../components/ui";

const EVENT_LABELS = {
  created: "Solicitud creada",
  approved: "Orden aprobada",
  rejected: "Orden rechazada",
  in_progress: "Retiro registrado",
  returned: "Devolución registrada",
  cancelled: "Reserva cancelada",
  no_pickup: "Cerrada por no retirado",
  late: "Retraso registrado",
  edited: "Carrito editado",
};

const EVENT_ICONS = {
  created: "calendar",
  approved: "checkCircle",
  rejected: "xCircle",
  in_progress: "box",
  returned: "checkCircle",
  cancelled: "xCircle",
  no_pickup: "alert",
  late: "alert",
  edited: "edit",
};

export default function AdminRequestDetail() {
  const { id } = useParams();
  const {
    state,
    approveOrder,
    rejectOrder,
    setOrderStatus,
    noPickupOrder,
    registerLate,
    removeOrderItem,
    addOrderItem,
    reassignOrderItem,
  } = useStore();
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [addResourceId, setAddResourceId] = useState("");
  const [addUnitId, setAddUnitId] = useState("");
  const [addError, setAddError] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [reassignItem, setReassignItem] = useState(null);
  const [reassignUnit, setReassignUnit] = useState("");
  const [busy, setBusy] = useState(false);

  const order = state.orders.find((candidate) => candidate.id === id);
  const firstPending = useMemo(
    () => state.orders.find((candidate) => candidate.status === "pending"),
    [state.orders]
  );

  useEffect(() => {
    setEditing(false);
  }, [id]);

  useEffect(() => {
    if (!id && firstPending) navigate(`/admin/solicitudes/${firstPending.id}`, { replace: true });
  }, [id, firstPending, navigate]);

  const requester = state.users.find((user) => user.id === order?.userId);
  const range = order ? getOrderRange(order) : null;
  const conflicts = useMemo(() => {
    if (!order || order.status !== "pending") return [];
    return findApprovalConflicts(order, state.orders, state.resources);
  }, [order, state.orders, state.resources]);

  // Recursos con unidades libres en el horario de la orden, para poder
  // agregar ítems que el solicitante olvidó sin crear una segunda reserva.
  const addOptions = useMemo(() => {
    if (!order) return [];
    const range = getOrderRange(order);
    if (!range) return [];
    const otherOrders = state.orders.filter((candidate) => candidate.id !== order.id);
    return state.resources
      .map((resource) => ({
        resource,
        units: resource.units.filter((unit) => {
          if (unit.status !== "available") return false;
          if (order.items.some((item) => item.unitId === unit.id)) return false;
          return getUnitAvailability(resource, unit, range, otherOrders).available;
        }),
      }))
      .filter((entry) => entry.units.length)
      .filter((entry) => !(entry.resource.soloProfesores && requester?.role === "student"));
  }, [order, requester, state.orders, state.resources]);

  const addCandidate = addOptions.find((entry) => entry.resource.id === addResourceId);

  if (!order) {
    return (
      <div className="f-card f-empty-panel">
        <div>
          <Icon name="clipboard" size={30} />
          <p style={{ marginTop: 10 }}>
            {firstPending ? t("Selecciona una solicitud para revisarla.") : t("No hay solicitudes pendientes.")}
          </p>
        </div>
      </div>
    );
  }

  const isPending = order.status === "pending";
  const isApproved = order.status === "approved";
  const isInProgress = order.status === "in_progress";
  const expired = isPending && isApprovalExpired(order);
  const showNoPickup = canMarkNoPickup(order);
  const showLate = canRegisterLate(order);

  function runAction(action, successMessage) {
    setBusy(true);
    window.setTimeout(() => {
      const result = action();
      setBusy(false);
      setConfirm(null);
      if (!result.ok) {
        if (result.error === "conflict") toast(t("No se puede aprobar: hay ítems sin disponibilidad."), "error");
        else if (result.error === "expired") toast(t("La hora de retiro ya pasó. Solo puedes rechazar esta solicitud."), "error");
        else if (result.error === "active-reservations") toast(t("No se puede cambiar el estado de una unidad con reservas activas."), "error");
        else toast(t("Ocurrió un error. Inténtalo de nuevo."), "error");
        return;
      }
      if (successMessage) toast(successMessage);
    }, 300);
  }

  function askApprove() {
    if (!order.items.length) {
      toast(t("La orden no tiene ítems. Agrega o rechaza la solicitud."), "error");
      return;
    }
    if (expired) {
      toast(t("La hora de retiro ya pasó. Solo puedes rechazar esta solicitud."), "error");
      return;
    }
    if (conflicts.length) {
      toast(t("No se puede aprobar: hay ítems sin disponibilidad."), "error");
      return;
    }
    setConfirm({
      title: t("¿Aprobar la orden {code}?", { code: order.id }),
      text: t("Los ítems quedarán bloqueados en el horario solicitado y se enviará un correo al solicitante."),
      label: t("Aprobar orden"),
      action: () => approveOrder(order.id),
      success: t("Orden aprobada. El solicitante recibió el comprobante por correo."),
    });
  }

  function submitReject() {
    if (!rejectReason.trim()) {
      setRejectError(t("Escribe el motivo del rechazo."));
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      const result = rejectOrder(order.id, rejectReason);
      setBusy(false);
      if (!result.ok) {
        setRejectError(t("Ocurrió un error. Inténtalo de nuevo."));
        return;
      }
      setRejectOpen(false);
      setRejectReason("");
      toast(t("Orden rechazada. El motivo se envió al solicitante."));
    }, 300);
  }

  function submitCancel() {
    if (!cancelReason.trim()) {
      setCancelError(t("Escribe el motivo de la cancelación."));
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      const result = setOrderStatus(order.id, "cancelled", cancelReason);
      setBusy(false);
      if (!result.ok) {
        setCancelError(t("Ocurrió un error. Inténtalo de nuevo."));
        return;
      }
      setCancelOpen(false);
      setCancelReason("");
      toast(t("Orden cancelada. El motivo se envió al solicitante."));
    }, 300);
  }

  const reassignAvailability = reassignItem
    ? getResource(reassignItem.resourceId)?.units
        .filter((unit) => unit.id !== reassignItem.unitId)
        .map((unit) => ({
          unit,
          availability: getUnitAvailability(
            getResource(reassignItem.resourceId),
            unit,
            range,
            state.orders.filter((candidate) => candidate.id !== order.id)
          ),
        }))
        .filter((entry) => entry.availability.available)
    : [];

  function submitReassign() {
    if (!reassignUnit) {
      toast(t("Selecciona una unidad válida."), "error");
      return;
    }
    const result = reassignOrderItem(order.id, reassignItem.id, reassignUnit);
    if (!result.ok) {
      toast(t("No hay otra unidad disponible para este horario."), "error");
      return;
    }
    toast(t("Unidad reasignada."));
    setReassignItem(null);
    setReassignUnit("");
  }

  function openAddItem() {
    setAddError("");
    setAddUnitId("");
    setAddResourceId(addOptions[0]?.resource.id || "");
    setAddItemOpen(true);
  }

  function submitAddItem() {
    if (!addResourceId || !addUnitId) {
      setAddError(t("Selecciona un recurso y una unidad."));
      return;
    }
    const result = addOrderItem(order.id, addResourceId, addUnitId);
    if (!result.ok) {
      setAddError(
        result.error === "duplicate"
          ? t("Esa unidad ya está en la orden.")
          : t("No se pudo agregar el ítem. Revisa la disponibilidad.")
      );
      return;
    }
    toast(t("Ítem agregado al carrito de la orden."));
    setAddItemOpen(false);
    setAddUnitId("");
  }

  return (
    <div className="f-review">
      <article className="f-card f-review-card">
        <div className="f-review-head">
          <div>
            <p className="f-eyebrow" style={{ marginBottom: 4 }}>{t("Solicitud de reserva")}</p>
            <h2 className="f-mono">{order.id}</h2>
            <p>{formatTimeRange(order.fromDate, order.fromTime, order.toDate, order.toTime, lang)}</p>
          </div>
          <StatusBadge status={order.status} />
        </div>

        <div className="f-review-user">
          <Avatar name={requester?.name || ""} />
          <div style={{ flex: 1 }}>
            <strong>{requester?.name || "—"}</strong>
            <span>{requester?.email} · {requester?.role === "professor" ? t("Docente") : t("Semestre {n}", { n: requester?.semester || "—" })}</span>
          </div>
          <span className="f-status">{t("Confiabilidad {n}%", { n: requester?.reliability || 0 })}</span>
        </div>

        {expired ? (
          <div className="f-alert is-warning" style={{ marginBottom: 14 }}>
            <span>{t("La hora de retiro ya pasó. Solo puedes rechazar esta solicitud.")}</span>
          </div>
        ) : null}

        {conflicts.length ? (
          <div className="f-alert is-danger" style={{ marginBottom: 14 }}>
            <span>{t("Hay unidades no disponibles. Edita el carrito o rechaza la solicitud.")}</span>
          </div>
        ) : null}

        <div className="f-review-items-head">
          <h2 style={{ margin: 0, fontSize: 14 }}>{t("Ítems solicitados ({n})", { n: order.items.length })}</h2>
          {isPending ? (
            <div className="f-review-items-actions">
              {editing ? (
                <button type="button" className="f-btn f-btn-outline f-btn-sm" onClick={openAddItem}>
                  <Icon name="plus" size={15} />
                  {t("Agregar ítem")}
                </button>
              ) : null}
              <button type="button" className="f-btn f-btn-outline f-btn-sm" onClick={() => setEditing((value) => !value)}>
                <Icon name={editing ? "check" : "edit"} size={15} />
                {editing ? t("Guardar cambios") : t("Editar carrito")}
              </button>
            </div>
          ) : null}
        </div>

        {order.items.length ? (
          <div className="f-review-items">
            {order.items.map((item) => {
              const resource = getResource(item.resourceId);
              return (
                <div className="f-review-item" key={item.id}>
                  <span className="f-review-item-img"><ResourceImage resource={resource} /></span>
                  <span className="f-review-item-copy">
                    <strong>{pick(item.name, lang)}</strong>
                    <span>{item.unitLabel} · {pick(resource?.category, lang)}</span>
                  </span>
                  {editing && isPending ? (
                    <span className="f-review-actions" style={{ marginTop: 0 }}>
                      <button
                        type="button"
                        className="f-btn f-btn-ghost f-btn-sm"
                        onClick={() => { setReassignItem(item); setReassignUnit(""); }}
                      >
                        {t("Reasignar")}
                      </button>
                      <button
                        type="button"
                        className="f-btn f-btn-ghost f-btn-sm"
                        onClick={() => {
                          const result = removeOrderItem(order.id, item.id);
                          if (result.ok) toast(t("Ítem quitado de la orden."), "info");
                        }}
                      >
                        {t("Quitar")}
                      </button>
                    </span>
                  ) : (
                    <span className="f-mono" style={{ fontSize: 12 }}>{item.unitLabel}</span>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="f-alert is-warning">{t("La orden no tiene ítems. Agrega o rechaza la solicitud.")}</div>
        )}

        {order.note ? (
          <div className="f-review-note">
            <strong>{t("Nota del solicitante")}:</strong> {order.note}
          </div>
        ) : null}

        {isPending ? (
          <div className="f-review-actions">
            <button
              type="button"
              className="f-btn f-btn-red"
              disabled={busy || expired || Boolean(conflicts.length)}
              onClick={askApprove}
            >
              <Icon name="check" size={17} />
              {t("Aprobar orden completa")}
            </button>
            <button type="button" className="f-btn f-btn-outline" onClick={() => setRejectOpen(true)} disabled={busy}>
              <Icon name="x" size={17} />
              {t("Rechazar")}
            </button>
          </div>
        ) : (
          <div className="f-review-actions">
            {isApproved ? (
              <button type="button" className="f-btn f-btn-black" onClick={() => setConfirm({
                title: t("¿Registrar el retiro?"),
                text: t("La orden pasará a En curso y el solicitante recibirá una notificación."),
                label: t("Registrar retiro"),
                action: () => setOrderStatus(order.id, "in_progress"),
                success: t("Estado actualizado."),
              })}>
                <Icon name="box" size={17} />
                {t("Registrar retiro")}
              </button>
            ) : null}
            {isInProgress ? (
              <button type="button" className="f-btn f-btn-black" onClick={() => setConfirm({
                title: t("¿Registrar la devolución?"),
                text: t("La orden pasará a Devuelta y los ítems quedarán libres."),
                label: t("Registrar devolución"),
                action: () => setOrderStatus(order.id, "returned"),
                success: t("Estado actualizado."),
              })}>
                <Icon name="checkCircle" size={17} />
                {t("Registrar devolución")}
              </button>
            ) : null}
            {showNoPickup ? (
              <button type="button" className="f-btn f-btn-outline" onClick={() => setConfirm({
                title: t("¿Cerrar por no retirado?"),
                text: t("La orden se cerrará como Cancelada con motivo No retirado y los ítems quedarán libres."),
                label: t("Cerrar por no retirado"),
                tone: "danger",
                action: () => noPickupOrder(order.id),
                success: t("Orden cerrada por no retirado. Los ítems quedaron libres."),
              })}>
                {t("No retirado")}
              </button>
            ) : null}
            {showLate ? (
              <button type="button" className="f-btn f-btn-ghost" onClick={() => setConfirm({
                title: t("¿Registrar retraso?"),
                text: t("Se registrará un incidente y se bloqueará la cuenta del solicitante por 2 semanas."),
                label: t("Registrar retraso"),
                tone: "danger",
                action: () => registerLate(order.id),
                success: t("Retraso registrado. Se aplicó un bloqueo de 2 semanas."),
              })}>
                <Icon name="clock" size={16} />
                {t("Registrar retraso")}
              </button>
            ) : null}
            {isApproved ? (
              <button type="button" className="f-btn f-btn-ghost" onClick={() => { setCancelError(""); setCancelOpen(true); }}>
                {t("Cancelar orden")}
              </button>
            ) : null}
          </div>
        )}
      </article>

      <div className="f-review-bottom">
        <article className="f-card f-review-card">
          <h2 style={{ marginTop: 0, fontSize: 15 }}>{t("Historial de la orden")}</h2>
          <ol className="f-timeline">
            {[...order.history].reverse().slice(0, 6).map((event, index) => (
              <li key={`${event.at}-${index}`} className={index === 0 ? "is-current" : ""}>
                <span className="f-timeline-icon"><Icon name={EVENT_ICONS[event.event] || "info"} size={16} /></span>
                <div>
                  <strong>{t(EVENT_LABELS[event.event] || event.event)}</strong>
                  <span>{formatDateTime(event.at, lang)} · {event.by}</span>
                  {event.detail ? <p>{event.detail}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        </article>

        <article className="f-card f-summary-card">
          <h2>{t("Solicitante")}</h2>
          <div className="f-summary-row">
            <span>{t("Nombre")}</span>
            <strong>{requester?.name}</strong>
          </div>
          <div className="f-summary-row">
            <span>{t("Contacto")}</span>
            <strong>{requester?.email}</strong>
          </div>
          <div className="f-summary-row">
            <span>{t("Incidentes")}</span>
            <strong>{requester?.incidents?.length || 0}</strong>
          </div>
          <div style={{ marginTop: 12 }}>
            <span style={{ fontSize: 11, color: "var(--f-muted)" }}>{t("Confiabilidad")}</span>
            <ReliabilityBar value={requester?.reliability || 0} />
          </div>
          {requester?.blockedUntil ? (
            <p className="f-inline-error" style={{ marginTop: 10 }}>
              {t("Bloqueada hasta {date}", { date: requester.blockedUntil })}
            </p>
          ) : null}
        </article>
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (!confirm) return;
          runAction(confirm.action, confirm.success);
        }}
        title={confirm?.title || ""}
        text={confirm?.text || ""}
        confirmLabel={confirm?.label}
        tone={confirm?.tone === "danger" ? "danger" : "primary"}
        loading={busy}
      />

      <Modal
        open={rejectOpen}
        onClose={() => { setRejectOpen(false); setRejectError(""); }}
        title={t("¿Rechazar la orden {code}?", { code: order.id })}
        description={t("Indica el motivo. El solicitante lo recibirá por correo.")}
        size="sm"
        footer={
          <>
            <button type="button" className="f-btn f-btn-outline" onClick={() => setRejectOpen(false)}>{t("Cancelar")}</button>
            <button type="button" className="f-btn f-btn-red" onClick={submitReject} disabled={busy}>{t("Rechazar orden")}</button>
          </>
        }
      >
        <label className="f-field">
          <span>{t("Motivo del rechazo")}</span>
          <textarea
            rows={4}
            value={rejectReason}
            onChange={(event) => { setRejectReason(event.target.value); setRejectError(""); }}
            placeholder={t("Ej. El equipo no está disponible en ese horario.")}
          />
        </label>
        {rejectError ? <p className="f-inline-error">{rejectError}</p> : null}
      </Modal>

      <Modal
        open={cancelOpen}
        onClose={() => { setCancelOpen(false); setCancelError(""); }}
        title={t("¿Cancelar la orden {code}?", { code: order.id })}
        description={t("La orden se cancelará y los ítems quedarán libres. El solicitante recibirá el motivo por correo.")}
        size="sm"
        footer={
          <>
            <button type="button" className="f-btn f-btn-outline" onClick={() => setCancelOpen(false)}>{t("Volver")}</button>
            <button type="button" className="f-btn f-btn-red" onClick={submitCancel} disabled={busy}>{t("Cancelar orden")}</button>
          </>
        }
      >
        <label className="f-field">
          <span>{t("Motivo de la cancelación")}</span>
          <textarea
            rows={4}
            value={cancelReason}
            onChange={(event) => { setCancelReason(event.target.value); setCancelError(""); }}
            placeholder={t("Ej. El equipo se dañó y no hay reemplazo.")}
          />
        </label>
        {cancelError ? <p className="f-inline-error">{cancelError}</p> : null}
      </Modal>

      <Modal
        open={addItemOpen}
        onClose={() => setAddItemOpen(false)}
        title={t("Agregar ítem al carrito")}
        description={t("Solo se muestran unidades libres para el horario de la orden.")}
        size="md"
        footer={
          <>
            <button type="button" className="f-btn f-btn-outline" onClick={() => setAddItemOpen(false)}>{t("Cancelar")}</button>
            <button type="button" className="f-btn f-btn-red" onClick={submitAddItem} disabled={!addUnitId || !addResourceId}>{t("Agregar a la orden")}</button>
          </>
        }
      >
        {addOptions.length ? (
          <>
            <label className="f-field">
              <span>{t("Recurso")}</span>
              <select
                value={addResourceId}
                onChange={(event) => {
                  setAddResourceId(event.target.value);
                  setAddUnitId("");
                  setAddError("");
                }}
              >
                {addOptions.map((entry) => (
                  <option key={entry.resource.id} value={entry.resource.id}>
                    {pick(entry.resource.name, lang)}
                  </option>
                ))}
              </select>
            </label>
            <div className="f-add-units">
              <p className="f-field-label">{t("Unidad")}</p>
              <div className="f-unit-row">
                {(addCandidate?.units || []).map((unit) => (
                  <button
                    key={unit.id}
                    type="button"
                    className={`f-unit ${addUnitId === unit.id ? "is-selected" : ""}`}
                    aria-pressed={addUnitId === unit.id}
                    onClick={() => { setAddUnitId(unit.id); setAddError(""); }}
                  >
                    {addUnitId === unit.id ? <Icon name="check" size={14} /> : null}
                    <span className="f-mono">{unit.label}</span>
                  </button>
                ))}
              </div>
            </div>
            {addError ? <p className="f-inline-error">{addError}</p> : null}
          </>
        ) : (
          <InfoCallout tone="warning" icon="alert">{t("No hay unidades libres para este horario.")}</InfoCallout>
        )}
      </Modal>

      <Modal
        open={Boolean(reassignItem)}
        onClose={() => setReassignItem(null)}
        title={t("Reasignar unidad")}
        description={t("Solo se muestran unidades libres para el horario de la orden.")}
        size="md"
        footer={
          <>
            <button type="button" className="f-btn f-btn-outline" onClick={() => setReassignItem(null)}>{t("Cancelar")}</button>
            <button type="button" className="f-btn f-btn-red" onClick={submitReassign} disabled={!reassignUnit}>{t("Reasignar")}</button>
          </>
        }
      >
        {reassignAvailability.length ? (
          <div className="f-unit-row">
            {reassignAvailability.map(({ unit }) => (
              <button
                key={unit.id}
                type="button"
                className={`f-unit ${reassignUnit === unit.id ? "is-selected" : ""}`}
                aria-pressed={reassignUnit === unit.id}
                onClick={() => setReassignUnit(unit.id)}
              >
                {reassignUnit === unit.id ? <Icon name="check" size={14} /> : null}
                <span className="f-mono">{unit.label}</span>
              </button>
            ))}
          </div>
        ) : (
          <InfoCallout tone="warning" icon="alert">{t("No hay otra unidad disponible para este horario.")}</InfoCallout>
        )}
      </Modal>
    </div>
  );
}
