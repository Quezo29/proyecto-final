import React, { useMemo, useState } from "react";
import { Outlet, useNavigate, useParams } from "react-router-dom";
import { useStore } from "../../lib/store";
import { useI18n } from "../../lib/useI18n";
import { formatDate } from "../../lib/dates";
import { Avatar } from "../../components/ui";
import Icon from "../../components/Icon";

const FILTERS = [
  { value: "pending", label: "Pendientes" },
  { value: "all", label: "Todas" },
  { value: "active", label: "Activas" },
  { value: "history", label: "Historial" },
];

function matchesFilter(order, filter) {
  if (filter === "all") return true;
  if (filter === "pending") return order.status === "pending";
  if (filter === "active") return ["approved", "in_progress"].includes(order.status);
  return ["returned", "rejected", "cancelled"].includes(order.status);
}

const STATUS_LABEL = {
  pending: "Pendiente",
  approved: "Aprobada",
  in_progress: "En curso",
  returned: "Devuelta",
  rejected: "Rechazada",
  cancelled: "Cancelada",
};

const STATUS_CLASS = {
  pending: "is-pending",
  approved: "is-available",
  in_progress: "is-pending",
  returned: "is-available",
  rejected: "is-reserved",
  cancelled: "is-reserved",
};

export default function AdminRequests() {
  const { state } = useStore();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const { id } = useParams();
  const [filter, setFilter] = useState("pending");
  const [search, setSearch] = useState("");

  const orders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return state.orders
      .filter((order) => matchesFilter(order, filter))
      .filter((order) => {
        if (!term) return true;
        const user = state.users.find((candidate) => candidate.id === order.userId);
        return `${order.id} ${user?.name || ""} ${user?.email || ""}`.toLowerCase().includes(term);
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [state.orders, state.users, filter, search]);

  const counts = {
    all: state.orders.length,
    pending: state.orders.filter((order) => order.status === "pending").length,
    active: state.orders.filter((order) => ["approved", "in_progress"].includes(order.status)).length,
    history: state.orders.filter((order) => ["returned", "rejected", "cancelled"].includes(order.status)).length,
  };

  const pendingCount = state.orders.filter((order) => order.status === "pending").length;

  return (
    <div className="f-admin-page">
      <div className="f-admin-title">
        <div>
          <h1>{t("Solicitudes de reserva")}</h1>
          <p>{t("Revisa la disponibilidad y aprueba o rechaza cada solicitud.")}</p>
        </div>
        <span className="f-status is-pending">
          {t("{n} pendientes", { n: pendingCount })}
        </span>
      </div>

      <div className="f-split">
        <aside className="f-card f-request-list" aria-label={t("Lista de solicitudes")}>
          <div className="f-request-tabs" role="tablist">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={filter === item.value}
                className={filter === item.value ? "is-active" : ""}
                onClick={() => setFilter(item.value)}
              >
                {t(item.label)} ({counts[item.value]})
              </button>
            ))}
          </div>
          <div className="f-request-search">
            <Icon name="search" size={15} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("Solicitante o código")}
              aria-label={t("Solicitante o código")}
            />
          </div>

          {orders.length ? (
            orders.map((order) => {
              const user = state.users.find((candidate) => candidate.id === order.userId);
              return (
                <button
                  key={order.id}
                  type="button"
                  className={`f-request-item ${id === order.id ? "is-active" : ""}`}
                  onClick={() => navigate(`/admin/solicitudes/${order.id}`)}
                >
                  <Avatar name={user?.name || ""} size="sm" />
                  <span className="f-request-item-main">
                    <strong>{user?.name || "—"}</strong>
                    <span className="f-mono">{order.id} · {formatDate(order.fromDate, lang)} · {order.fromTime}</span>
                  </span>
                  <span className={`f-status ${STATUS_CLASS[order.status] || ""}`}>
                    {t(STATUS_LABEL[order.status] || order.status)}
                  </span>
                </button>
              );
            })
          ) : (
            <p className="f-request-empty">{t("No hay solicitudes con esos filtros.")}</p>
          )}
        </aside>

        <section aria-label={t("Detalle de la solicitud")}>
          <Outlet />
        </section>
      </div>
    </div>
  );
}
