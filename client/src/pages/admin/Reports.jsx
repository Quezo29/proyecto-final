import React, { useMemo } from "react";
import { useStore } from "../../lib/store";
import { useI18n } from "../../lib/useI18n";
import { CATEGORIES, pick } from "../../data/catalog";
import { formatDate, formatDateTime, HOLIDAYS } from "../../lib/dates";
import Icon from "../../components/Icon";
import { useToast } from "../../components/ui";

const STATUS_LABELS = {
  pending: "Pendiente",
  approved: "Aprobada",
  in_progress: "En curso",
  returned: "Devuelta",
  rejected: "Rechazada",
  cancelled: "Cancelada",
};

function downloadCsv(filename, rows) {
  const csv = rows
    .map((row) =>
      row
        .map((cell) => {
          const value = String(cell ?? "");
          return /[",;\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
        })
        .join(";")
    )
    .join("\r\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function AdminReports() {
  const { state } = useStore();
  const { t, lang } = useI18n();
  const { toast } = useToast();

  const metrics = useMemo(() => {
    const orders = state.orders;
    const decided = orders.filter((order) => order.status !== "pending");
    const approved = orders.filter((order) => ["approved", "in_progress", "returned"].includes(order.status));
    const returned = orders.filter((order) => order.status === "returned");
    const incidents = state.users.reduce((sum, user) => sum + user.incidents.length, 0);
    return {
      total: orders.length,
      approved: approved.length,
      returned: returned.length,
      incidents,
      approvalRate: decided.length ? Math.round((approved.length / decided.length) * 100) : 0,
      returnRate: approved.length ? Math.round((returned.length / approved.length) * 100) : 0,
    };
  }, [state.orders, state.users]);

  const categoryUsage = useMemo(() => {
    const counts = {};
    for (const order of state.orders) {
      for (const item of order.items) {
        const resource = state.resources.find((candidate) => candidate.id === item.resourceId);
        const key = resource?.categoryKey || "otros";
        counts[key] = (counts[key] || 0) + 1;
      }
    }
    return Object.entries(counts)
      .map(([key, value]) => ({
        key,
        label: CATEGORIES[key] ? pick(CATEGORIES[key], lang) : key,
        value,
      }))
      .sort((a, b) => b.value - a.value);
  }, [state.orders, state.resources, lang]);

  const semesterUsage = useMemo(() => {
    const counts = {};
    for (const user of state.users.filter((candidate) => candidate.role === "student")) {
      const count = state.orders.filter((order) => order.userId === user.id).length;
      if (!count) continue;
      const key = user.semester || 1;
      counts[key] = (counts[key] || 0) + count;
    }
    return Object.entries(counts)
      .map(([semester, value]) => ({ semester, value }))
      .sort((a, b) => Number(a.semester) - Number(b.semester));
  }, [state.orders, state.users]);

  const statusCounts = useMemo(
    () =>
      Object.keys(STATUS_LABELS).map((status) => ({
        status,
        count: state.orders.filter((order) => order.status === status).length,
      })),
    [state.orders]
  );

  const maxCategory = Math.max(1, ...categoryUsage.map((entry) => entry.value));
  const maxStatus = Math.max(1, ...statusCounts.map((entry) => entry.count));
  const maxSemester = Math.max(1, ...semesterUsage.map((entry) => entry.value));

  function exportCsv() {
    const rows = [
      [t("COCOA Reserva · Reporte de demostración"), ""],
      [t("Generado"), formatDateTime(new Date(), lang)],
      [t("Total de órdenes"), metrics.total],
      [t("Tasa de aprobación"), `${metrics.approvalRate}%`],
      [t("Tasa de devolución"), `${metrics.returnRate}%`],
      [t("Incidentes registrados"), metrics.incidents],
      [],
      [t("Código"), t("Solicitante"), t("Estado"), t("Retiro"), t("Devolución"), t("Ítems"), t("Notas")],
      ...state.orders.map((order) => {
        const user = state.users.find((candidate) => candidate.id === order.userId);
        return [
          order.id,
          user?.name || "",
          t(STATUS_LABELS[order.status] || order.status),
          `${order.fromDate} ${order.fromTime}`,
          `${order.toDate} ${order.toTime}`,
          order.items.map((item) => `${pick(item.name, lang)} ${item.unitLabel}`).join(" | "),
          order.note || "",
        ];
      }),
    ];
    downloadCsv(`cocoa-reserva-reporte-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    toast(t("CSV descargado."));
  }

  return (
    <div className="f-admin-page">
      <div className="f-admin-title">
        <div>
          <h1>{t("Reportes y feriados")}</h1>
          <p>{t("Uso semestral de la bodega y días bloqueados para retiro.")}</p>
        </div>
        <button type="button" className="f-btn f-btn-black" onClick={exportCsv}>
          <Icon name="download" size={17} />
          {t("Exportar CSV")}
        </button>
      </div>

      <div className="f-reports-grid">
        <article className="f-card f-report-stat">
          <span>{t("Órdenes totales")}</span>
          <strong>{metrics.total}</strong>
        </article>
        <article className="f-card f-report-stat">
          <span>{t("Tasa de aprobación")}</span>
          <strong>{metrics.approvalRate}%</strong>
        </article>
        <article className="f-card f-report-stat">
          <span>{t("Tasa de devolución")}</span>
          <strong>{metrics.returnRate}%</strong>
        </article>
        <article className="f-card f-report-stat">
          <span>{t("Incidentes")}</span>
          <strong>{metrics.incidents}</strong>
        </article>
      </div>

      <div className="f-report-columns">
        <article className="f-card f-report-card">
          <h2>{t("Ocupación por categoría")}</h2>
          <div className="f-report-bars">
            {categoryUsage.length ? (
              categoryUsage.map((entry) => (
                <div className="f-report-bar" key={entry.key}>
                  <span>
                    <span>{entry.label}</span>
                    <strong className="f-mono">{entry.value}</strong>
                  </span>
                  <span className="f-report-track">
                    <div style={{ width: `${Math.max(6, (entry.value / maxCategory) * 100)}%` }} />
                  </span>
                </div>
              ))
            ) : (
              <p className="f-avail-note">{t("Todavía no hay datos suficientes.")}</p>
            )}
          </div>
        </article>

        <article className="f-card f-report-card">
          <h2>{t("Solicitudes por estado")}</h2>
          <div className="f-report-bars">
            {statusCounts.map((entry) => (
              <div className="f-report-bar" key={entry.status}>
                <span>
                  <span>{t(STATUS_LABELS[entry.status])}</span>
                  <strong className="f-mono">{entry.count}</strong>
                </span>
                <span className="f-report-track">
                  <div style={{ width: `${Math.max(4, (entry.count / maxStatus) * 100)}%` }} />
                </span>
              </div>
            ))}
          </div>
        </article>

        <article className="f-card f-report-card">
          <h2>{t("Uso por semestre")}</h2>
          <div className="f-report-bars">
            {semesterUsage.length ? (
              semesterUsage.map((entry) => (
                <div className="f-report-bar" key={entry.semester}>
                  <span>
                    <span>{t("Semestre {n}", { n: entry.semester })}</span>
                    <strong className="f-mono">{entry.value}</strong>
                  </span>
                  <span className="f-report-track">
                    <div style={{ width: `${Math.max(6, (entry.value / maxSemester) * 100)}%` }} />
                  </span>
                </div>
              ))
            ) : (
              <p className="f-avail-note">{t("Todavía no hay datos suficientes.")}</p>
            )}
          </div>
        </article>

        <article className="f-card f-report-card">
          <h2>{t("Feriados y bloqueos")}</h2>
          <p className="f-avail-note" style={{ marginTop: -8 }}>
            {t("No se permiten retiros ni devoluciones en estas fechas.")}
          </p>
          <div className="f-holiday-list">
            {Array.from(HOLIDAYS).sort().map((date) => (
              <div className="f-holiday-row" key={date}>
                <div>
                  <strong>{formatDate(date, lang)}</strong>
                  <span className="f-mono">{date}</span>
                </div>
                <span className="f-status is-reserved">{t("Bloqueado")}</span>
              </div>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
