import React, { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "../lib/store";
import { useI18n } from "../lib/useI18n";
import { pick } from "../data/catalog";
import { formatTimeRange } from "../lib/dates";
import Icon from "../components/Icon";
import { EmptyState, StatusBadge } from "../components/ui";

export default function Confirmation() {
  const { id } = useParams();
  const { state } = useStore();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const order = state.orders.find((candidate) => candidate.id === id);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  if (!order) {
    return (
      <div className="f-container f-empty-page">
        <EmptyState
          icon="clipboard"
          title={t("No encontramos esa solicitud.")}
          action={<button type="button" className="f-btn f-btn-red" onClick={() => navigate("/mis-reservas")}>{t("Mis reservas")}</button>}
        />
      </div>
    );
  }

  return (
    <div className="f-container f-confirm-page">
      <h1 className="f-h1">{t("Solicitud enviada")}</h1>

      <div className="f-confirm-banner">
        <Icon name="info" size={19} />
        <p>
          {t("Solicitud")} <strong className="f-mono">{order.id}</strong> {t("enviada como")}{" "}
          <strong>{t("Pendiente de aprobación")}</strong>. {t("Espera el correo de Bodega COCOA antes de acudir a retirar.")}
        </p>
      </div>

      <section className="f-card f-confirm-card">
        <p className="f-mono f-confirm-code">{t("Orden")} {order.id}</p>
        <p className="f-confirm-range">
          {formatTimeRange(order.fromDate, order.fromTime, order.toDate, order.toTime, lang)}
        </p>
        <div className="f-confirm-status">
          <StatusBadge status={order.status} />
        </div>

        <h2>{t("Ítems solicitados")}</h2>
        <ul className="f-confirm-items">
          {order.items.map((item) => (
            <li key={item.id}>
              {pick(item.name, lang)} <span className="f-mono">{item.unitLabel}</span>
            </li>
          ))}
        </ul>

        {order.note ? (
          <>
            <h2>{t("Notas")}</h2>
            <p className="f-confirm-note-text">{order.note}</p>
          </>
        ) : null}
      </section>

      <div className="f-confirm-actions">
        <button type="button" className="f-btn f-btn-red" onClick={() => navigate("/mis-reservas")}>
          {t("Ir a Mis reservas")}
        </button>
        <button type="button" className="f-btn f-btn-outline" onClick={() => navigate("/catalogo")}>
          {t("Volver al catálogo")}
        </button>
      </div>
    </div>
  );
}
