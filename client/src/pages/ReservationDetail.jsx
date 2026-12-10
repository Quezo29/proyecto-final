import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "../lib/store";
import { useI18n } from "../lib/useI18n";
import { getResource, pick } from "../data/catalog";
import { formatDateTime, formatTimeRange, hoursUntil, todayISO } from "../lib/dates";
import { getOrderRange } from "../lib/availability";
import { downloadReceiptPdf } from "../lib/receipt";
import Icon from "../components/Icon";
import { ConfirmDialog, EmptyState, InfoCallout, ResourceImage, StatusBadge, useToast } from "../components/ui";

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

function canCancel(order) {
  if (!["pending", "approved"].includes(order.status)) return false;
  const range = getOrderRange(order);
  if (!range) return false;
  return range.start.getTime() - Date.now() >= 60 * 60 * 1000;
}

export default function ReservationDetail() {
  const { id } = useParams();
  const { state, currentUser, cancelOrder } = useStore();
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const order = state.orders.find((candidate) => candidate.id === id);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  if (!order || order.userId !== currentUser?.id) {
    return (
      <div className="f-container f-empty-page">
        <EmptyState
          icon="clipboard"
          title={t("No encontramos esa página.")}
          action={<button type="button" className="f-btn f-btn-red" onClick={() => navigate("/mis-reservas")}>{t("Volver a mis reservas")}</button>}
        />
      </div>
    );
  }

  const range = getOrderRange(order);
  const cancellable = canCancel(order);
  const approvedEvent = order.history.find((event) => event.event === "approved");
  const remaining = range ? hoursUntil(range.start) : 0;
  const scheduleText = formatTimeRange(order.fromDate, order.fromTime, order.toDate, order.toTime, lang);
  const canDownload = ["approved", "in_progress", "returned"].includes(order.status);
  const receiptStatus = {
    approved: "Aprobada",
    in_progress: "En curso",
    returned: "Devuelta",
  }[order.status];

  function handleDownloadReceipt() {
    downloadReceiptPdf({
      order,
      requester: currentUser,
      approver: approvedEvent?.by,
      issuedAt: formatDateTime(new Date(), lang),
      schedule: scheduleText,
      labels: {
        receipt: t("Comprobante de reserva"),
        status: t("Estado"),
        statusValue: t(receiptStatus || "Aprobada"),
        issued: t("Emitido"),
        schedule: t("Horario"),
        requester: t("Solicitante"),
        professor: t("Docente"),
        semester: (value) => t("Semestre {n}", { n: value }),
        items: t("Ítems de la orden"),
        note: t("Nota de la solicitud"),
        approvedBy: t("Aprobada por"),
        document: t("Documento generado por COCOA Reserva · Prototipo"),
        page: t("Página 1 de 1"),
      },
    });
    toast(t("Comprobante PDF descargado."));
  }

  function handleCancel() {
    const result = cancelOrder(order.id);
    setConfirmCancel(false);
    if (!result.ok) {
      if (result.error === "too-late") toast(t("Ya no puedes cancelar: faltan menos de 60 minutos para el retiro."), "error");
      else toast(t("La cancelación ya no está disponible para esta reserva."), "error");
      return;
    }
    toast(t("Reserva cancelada. Los ítems quedaron libres."));
  }

  return (
    <div className="f-container f-res-detail">
      <button type="button" className="f-back" onClick={() => navigate("/mis-reservas")}>
        <Icon name="arrowLeft" size={16} />
        {t("Volver a mis reservas")}
      </button>

      <div className="f-res-head">
        <div>
          <p className="f-eyebrow">{t("Detalle de la reserva")}</p>
          <h1 className="f-mono">{order.id}</h1>
          <p>{scheduleText}</p>
        </div>
        <div className="f-res-head-actions">
          <StatusBadge status={order.status} />
          {cancellable ? (
            <button type="button" className="f-btn f-btn-outline f-btn-sm" onClick={() => setConfirmCancel(true)}>
              {t("Cancelar reserva")}
            </button>
          ) : null}
        </div>
      </div>

      {order.status === "rejected" ? (
        <InfoCallout tone="error" icon="xCircle" title={t("Motivo del rechazo")}>
          {order.rejectionReason || t("No especificado")}
        </InfoCallout>
      ) : null}
      {order.status === "cancelled" ? (
        <div style={{ marginBottom: 16 }}>
          <InfoCallout tone="neutral" icon="info" title={t("Motivo de cancelación")}>
            {order.cancellationReason || t("No especificado")}
          </InfoCallout>
        </div>
      ) : null}
      {order.status === "approved" && remaining > 0 && remaining < 1 ? (
        <div style={{ marginBottom: 16 }}>
          <InfoCallout tone="warning" icon="clock">
            {t("Ya no puedes cancelar: faltan menos de 60 minutos para el retiro.")}
          </InfoCallout>
        </div>
      ) : null}

      <div className="f-res-layout">
        <section className="f-res-main">
          <article className="f-card f-res-card">
            <h2>{t("Ítems de la orden")}</h2>
            <div className="f-res-items">
              {order.items.map((item) => {
                const resource = getResource(item.resourceId);
                return (
                  <div className="f-res-item" key={item.id}>
                    <span className="f-res-item-img"><ResourceImage resource={resource} /></span>
                    <span className="f-res-item-copy">
                      <strong>{pick(item.name, lang)}</strong>
                      <span>{item.unitLabel} · {pick(resource?.category, lang)}</span>
                    </span>
                    {order.status === "approved" ? (
                      <StatusBadge status="reserved" label={t("Reservado")} />
                    ) : order.status === "in_progress" ? (
                      <StatusBadge status="reserved" label={t("En uso")} />
                    ) : order.status === "returned" ? (
                      <StatusBadge status="returned" label={t("Devuelto")} />
                    ) : null}
                  </div>
                );
              })}
            </div>
            {order.note ? (
              <div className="f-res-note">
                <span>{t("Nota de la solicitud")}</span>
                <p>{order.note}</p>
              </div>
            ) : null}
          </article>

          <article className="f-card f-res-card">
            <h2>{t("Historial de la orden")}</h2>
            <ol className="f-timeline">
              {[...order.history].reverse().map((event, index) => (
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
        </section>

        <aside>
          <article className="f-card f-summary-card">
            <h2>{t("Resumen")}</h2>
            <div className="f-summary-row">
              <span>{t("Horario")}</span>
              <strong>{scheduleText}</strong>
            </div>
            <div className="f-summary-row">
              <span>{t("Solicitante")}</span>
              <strong>{currentUser.name}</strong>
            </div>
            <div className="f-summary-row">
              <span>{t("Contacto")}</span>
              <strong>{currentUser.email}</strong>
            </div>
            {approvedEvent ? (
              <div className="f-summary-row">
                <span>{t("Aprobada por")}</span>
                <strong>{approvedEvent.by}</strong>
              </div>
            ) : null}
            <p className="f-avail-note">{t("Puedes cancelar hasta 1 hora antes del retiro.")}</p>
            <button
              type="button"
              className="f-btn f-btn-outline f-btn-block"
              disabled={!canDownload}
              onClick={handleDownloadReceipt}
              title={canDownload ? t("Descargar comprobante PDF") : t("Disponible cuando la solicitud esté aprobada")}
            >
              <Icon name="download" size={16} />
              {t("Descargar comprobante PDF")}
            </button>
            <p className="f-avail-note">
              {canDownload
                ? t("Comprobante disponible para reservas aprobadas, en curso o devueltas.")
                : t("El comprobante estará disponible cuando la solicitud sea aprobada.")}
            </p>
          </article>

          <div className="f-help-card">
            <Icon name="mail" size={19} />
            <div>
              <strong>{t("¿Necesitas ayuda?")}</strong>
              <span>bodega@usfq.edu.ec</span>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={handleCancel}
        title={t("¿Cancelar la reserva?")}
        text={t("La reserva se cancelará y los ítems quedarán libres. Esta acción no se puede deshacer.")}
        confirmLabel={t("Sí, cancelar")}
        tone="danger"
      />
    </div>
  );
}
