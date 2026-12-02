import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../lib/store";
import { useI18n } from "../lib/useI18n";
import { pick } from "../data/catalog";
import { formatTimeRange } from "../lib/dates";
import { EmptyState, StatusBadge } from "../components/ui";

export default function MyReservations() {
  const { state, currentUser } = useStore();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [tab, setTab] = useState("active");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const orders = useMemo(
    () =>
      state.orders
        .filter((order) => order.userId === currentUser?.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [state.orders, currentUser?.id]
  );

  const active = orders.filter((order) => ["pending", "approved", "in_progress"].includes(order.status));
  const history = orders.filter((order) => ["returned", "rejected", "cancelled"].includes(order.status));
  const visible = tab === "active" ? active : history;

  return (
    <div className="f-reservations-page">
      <div className="f-container f-reservations-tabs">
        <button type="button" className={tab === "active" ? "is-active" : ""} onClick={() => setTab("active")}>
          {t("Activas y pendientes ({n})", { n: active.length })}
        </button>
        <button type="button" className={tab === "history" ? "is-active" : ""} onClick={() => setTab("history")}>
          {t("Historial ({n})", { n: history.length })}
        </button>
      </div>

      <div className="f-container f-reservations-body">
        <h1 className="f-h1">{t("Mis reservas")}</h1>

        {visible.length ? (
          <div className="f-reservations-grid">
            {visible.map((order) => (
              <button
                type="button"
                className="f-card f-reservation-card"
                key={order.id}
                onClick={() => navigate(`/mis-reservas/${order.id}`)}
              >
                <div className="f-reservation-head">
                  <strong className="f-mono">{order.id}</strong>
                  <StatusBadge status={order.status} />
                </div>
                <p className="f-reservation-items">
                  {order.items.map((item) => `${pick(item.name, lang)} ${item.unitLabel}`).join(" + ")}
                </p>
                <p className="f-reservation-range f-mono">
                  {formatTimeRange(order.fromDate, order.fromTime, order.toDate, order.toTime, lang)}
                </p>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState
            icon="clipboard"
            title={orders.length ? t("No hay reservas en este filtro.") : t("Todavía no tienes reservas")}
            text={orders.length ? t("Cambia la pestaña para ver otras reservas.") : t("Cuando envíes una solicitud, aparecerá aquí con su estado.")}
            action={
              !orders.length ? (
                <button type="button" className="f-btn f-btn-red" onClick={() => navigate("/catalogo")}>
                  {t("Explorar catálogo")}
                </button>
              ) : null
            }
          />
        )}
      </div>
    </div>
  );
}
