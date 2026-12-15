import React from "react";
import { EXTENDED_RETURN_TIMES, PICKUP_TIMES, RETURN_TIMES, formatTimeRange, todayISO } from "../lib/dates";
import { useI18n } from "../lib/useI18n";
import Icon from "./Icon";

/**
 * Selector de fechas y horas de retiro/devolución.
 * Se usa en el catálogo, en el inicio y en el carrito para que el estudiante
 * pueda cambiar el horario sin tener que volver a otra página.
 */
export default function AvailabilityBar({
  range,
  errors = {},
  onChange,
  title,
  compact = false,
  note,
}) {
  const { t, lang } = useI18n();
  const error = errors.fromDate || errors.toDate || errors.fromTime || errors.toTime;

  return (
    <section className={`f-avail${compact ? " is-compact" : ""}`}>
      {title ? (
        compact ? (
          <h2 className="f-avail-title">{title}</h2>
        ) : (
          <h1 className="f-h1">{title}</h1>
        )
      ) : null}
      <div className="f-avail-fields">
        <label className="f-avail-date">
          <span className="sr-only">{t("Fecha de retiro")}</span>
          <Icon name="calendar" size={18} />
          <input
            type="date"
            min={todayISO()}
            value={range.fromDate}
            onChange={(event) => onChange("fromDate", event.target.value)}
            aria-invalid={Boolean(errors.fromDate)}
          />
        </label>
        <div className="f-avail-times">
          <label>
            <span>{t("Retiro")}</span>
            <select
              value={range.fromTime}
              onChange={(event) => onChange("fromTime", event.target.value)}
              aria-invalid={Boolean(errors.fromTime)}
            >
              {PICKUP_TIMES.map((time) => (
                <option key={time} value={time}>{time}</option>
              ))}
            </select>
          </label>
          <label>
            <span>{t("Devolución")}</span>
            <select
              value={range.toTime}
              onChange={(event) => onChange("toTime", event.target.value)}
              aria-invalid={Boolean(errors.toTime)}
            >
              <optgroup label={t("Horario regular")}>
                {RETURN_TIMES.map((time) => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </optgroup>
              <optgroup label={t("Horario extendido (solo equipos fijos)")}>
                {EXTENDED_RETURN_TIMES.map((time) => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </optgroup>
            </select>
          </label>
        </div>
        <label className="f-avail-date">
          <span className="sr-only">{t("Fecha de devolución")}</span>
          <Icon name="calendar" size={18} />
          <input
            type="date"
            min={range.fromDate || todayISO()}
            value={range.toDate}
            onChange={(event) => onChange("toDate", event.target.value)}
            aria-invalid={Boolean(errors.toDate)}
          />
        </label>
      </div>
      <p className={`f-avail-note${error ? " is-error" : ""}`} role={error ? "alert" : undefined}>
        {error || note || t("Horario bodega: lun–vie 08:30 a 17:20. Incluye 30 min de revisión.")}
      </p>
      <p className="f-avail-range">
        {formatTimeRange(range.fromDate, range.fromTime, range.toDate, range.toTime, lang)}
      </p>
    </section>
  );
}
