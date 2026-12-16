import React, { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon";
import { useI18n } from "../lib/useI18n";

export function Button({
  children,
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  loading = false,
  className = "",
  type = "button",
  ...rest
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} btn-${size} ${className}`}
      disabled={loading || rest.disabled}
      {...rest}
    >
      {loading ? <span className="btn-spinner" aria-hidden="true" /> : icon ? <Icon name={icon} size={18} /> : null}
      <span>{loading ? "…" : children}</span>
      {iconRight ? <Icon name={iconRight} size={18} /> : null}
    </button>
  );
}

export function IconButton({ label, icon, variant = "ghost", size = 20, className = "", ...rest }) {
  return (
    <button
      type="button"
      className={`icon-btn icon-btn-${variant} ${className}`}
      aria-label={label}
      title={label}
      {...rest}
    >
      <Icon name={icon} size={size} />
    </button>
  );
}

export function Badge({ children, tone = "neutral", icon, className = "" }) {
  return (
    <span className={`badge badge-${tone} ${className}`}>
      {icon ? React.isValidElement(icon) ? icon : <Icon name={icon} size={14} /> : null}
      {children}
    </span>
  );
}

const STATUS_TONES = {
  pending: "warning",
  approved: "success",
  in_progress: "info",
  returned: "neutral",
  rejected: "danger",
  cancelled: "neutral",
  available: "success",
  reserved: "info",
  maintenance: "warning",
  damaged: "danger",
  lost: "danger",
  blocked: "danger",
  active: "success",
};

const STATUS_LABELS = {
  pending: "Pendiente de aprobación",
  approved: "Aprobada",
  in_progress: "En curso",
  returned: "Devuelta",
  rejected: "Rechazada",
  cancelled: "Cancelada",
  available: "Disponible",
  reserved: "Reservado",
  maintenance: "En mantenimiento",
  damaged: "Dañado",
  lost: "Extraviado",
  blocked: "Bloqueada",
  active: "Activa",
};

export function StatusBadge({ status, label, className = "" }) {
  const { t } = useI18n();
  return (
    <Badge tone={STATUS_TONES[status] || "neutral"} className={`status-badge ${className}`}>
      <span className="status-dot" aria-hidden="true" />
      {label || t(STATUS_LABELS[status] || status)}
    </Badge>
  );
}

export function Field({ label, htmlFor, hint, error, required, children, className = "" }) {
  return (
    <div className={`field ${error ? "field-error" : ""} ${className}`}>
      {label ? (
        <label htmlFor={htmlFor} className="field-label">
          {label}
          {required ? <span className="field-required"> ({required})</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="field-message field-message-error" id={`${htmlFor}-error`}>
          <Icon name="alert" size={15} />
          {error}
        </p>
      ) : hint ? (
        <p className="field-message" id={`${htmlFor}-hint`}>{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className = "", ...rest }) {
  return <input className={`input ${className}`} {...rest} />;
}

export function Select({ className = "", children, ...rest }) {
  return (
    <span className="select-wrap">
      <select className={`input select ${className}`} {...rest}>
        {children}
      </select>
      <Icon name="chevronDown" size={17} className="select-chevron" />
    </span>
  );
}

export function SearchInput({ value, onChange, placeholder, className = "" }) {
  return (
    <div className={`search-input ${className}`}>
      <Icon name="search" size={18} />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  );
}

export function Tabs({ items, value, onChange, className = "" }) {
  return (
    <div className={`tabs ${className}`} role="tablist">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={value === item.value}
          className={`tab ${value === item.value ? "is-active" : ""}`}
          onClick={() => onChange(item.value)}
        >
          {item.label}
          {item.count !== undefined ? <span className="tab-count">{item.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  variant = "modal",
  labelledBy,
}) {
  const panelRef = useRef(null);
  const previousFocus = useRef(null);
  const onCloseRef = useRef(onClose);
  const generatedId = useId();
  const titleId = labelledBy || `modal-title-${generatedId}`;

  // Mantiene el callback actual sin reiniciar el efecto en cada render:
  // si el efecto dependiera de onClose, escribir en un campo (que re-renderiza
  // al padre y recrea el callback) devolvería el foco al botón que abrió el modal.
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    previousFocus.current = document.activeElement;
    const panel = panelRef.current;
    const firstField = panel?.querySelector(
      'input:not([disabled]), textarea:not([disabled]), select:not([disabled])'
    );
    const firstControl = panel?.querySelector(
      'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    );
    const focusable = firstField || firstControl;
    const focusTimer = window.setTimeout(() => focusable?.focus(), 30);
    function onKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const nodes = Array.from(
        panel.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((node) => node.offsetParent !== null);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = originalOverflow;
      previousFocus.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className={`modal-overlay ${variant === "drawer" ? "drawer-overlay" : ""}`} onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose?.();
    }}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? `${titleId}-desc` : undefined}
        className={`modal-panel modal-${size} ${variant === "drawer" ? "drawer-panel" : ""}`}
      >
        <div className="modal-header">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description ? <p id={`${titleId}-desc`} className="modal-description">{description}</p> : null}
          </div>
          <IconButton label="Cerrar" icon="x" onClick={onClose} />
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-footer">{footer}</div> : null}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  text,
  confirmLabel,
  cancelLabel,
  tone = "primary",
  loading = false,
}) {
  const { t } = useI18n();
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={text}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel || t("No, volver")}
          </Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
            {confirmLabel || t("Sí, continuar")}
          </Button>
        </>
      }
    >
      {null}
    </Modal>
  );
}
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  useEffect(() => () => {
    for (const timer of timers.current.values()) window.clearTimeout(timer);
  }, []);

  function remove(id) {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
  }

  function toast(message, tone = "success", duration = 4200) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((current) => [...current.slice(-3), { id, message, tone }]);
    timers.current.set(id, window.setTimeout(() => remove(id), duration));
  }

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="toast-viewport" aria-live="polite" aria-atomic="false">
        {toasts.map((item) => (
          <div key={item.id} className={`toast toast-${item.tone}`} role="status">
            <span className="toast-icon">
              <Icon
                name={item.tone === "error" ? "alert" : item.tone === "info" ? "info" : "checkCircle"}
                size={19}
              />
            </span>
            <span>{item.message}</span>
            <button type="button" className="toast-close" onClick={() => remove(item.id)} aria-label="Cerrar">
              <Icon name="x" size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast debe usarse dentro de ToastProvider");
  return context;
}

export function EmptyState({ icon = "box", title, text, action, className = "" }) {
  return (
    <div className={`empty-state ${className}`}>
      <span className="empty-icon"><Icon name={icon} size={30} /></span>
      <h3>{title}</h3>
      {text ? <p>{text}</p> : null}
      {action}
    </div>
  );
}

export function Stepper({ step }) {
  const { t } = useI18n();
  const steps = [
    { n: 1, label: t("Fechas") },
    { n: 2, label: t("Recursos") },
    { n: 3, label: t("Carrito") },
    { n: 4, label: t("Enviada") },
  ];
  return (
    <div className="stepper" aria-label={t("Paso {n} de 4", { n: step })}>
      <div className="stepper-mobile">
        <span>{t("Paso {n} de 4", { n: step })}</span>
        <div className="stepper-progress"><span style={{ width: `${(step / 4) * 100}%` }} /></div>
      </div>
      <ol className="stepper-desktop">
        {steps.map((item) => (
          <li key={item.n} className={item.n === step ? "is-current" : item.n < step ? "is-done" : ""}>
            <span className="stepper-dot">{item.n < step ? <Icon name="check" size={14} /> : item.n}</span>
            <span>{item.label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const CATEGORY_ICONS = {
  camaras: "camera",
  grabadoras: "recorder",
  microfonos: "mic",
  tripodes: "tripod",
  luces: "light",
  monitores: "monitor",
  vr: "vr",
  espacios: "space",
};

export function ResourceImage({ resource, className = "", children }) {
  const { t } = useI18n();
  const icon =
    CATEGORY_ICONS[resource?.categoryKey] || resource?.category?.icon || (resource?.kind === "space" ? "space" : "box");
  if (resource?.image) {
    return (
      <div className={`resource-image ${className}`}>
        <img src={resource.image} alt={resource.name.es} loading="lazy" />
        {children}
      </div>
    );
  }
  return (
    <div className={`resource-image resource-image-empty ${className}`} role="img" aria-label={t("Sin foto")}>
      <Icon name={icon} size={40} strokeWidth={1.2} />
      <span>{t("Sin foto")}</span>
      {children}
    </div>
  );
}

export function Avatar({ name = "", size = "md" }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return <span className={`avatar avatar-${size}`} aria-hidden="true">{initials || "?"}</span>;
}

export function ReliabilityBar({ value = 0, showLabel = true }) {
  const tone = value >= 85 ? "high" : value >= 65 ? "medium" : "low";
  return (
    <div className={`reliability reliability-${tone}`}>
      <div className="reliability-track">
        <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
      {showLabel ? <strong>{value}%</strong> : null}
    </div>
  );
}

export function SectionHeader({ eyebrow, title, text, action, className = "" }) {
  return (
    <div className={`section-header ${className}`}>
      <div>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {text ? <p className="section-subtitle">{text}</p> : null}
      </div>
      {action ? <div className="section-action">{action}</div> : null}
    </div>
  );
}

export function InfoCallout({ tone = "info", icon = "info", title, children, className = "" }) {
  return (
    <div className={`callout callout-${tone} ${className}`}>
      <Icon name={icon} size={19} />
      <div>
        {title ? <strong>{title}</strong> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function Spinner({ label }) {
  return (
    <span className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden="true" />
      {label ? <span>{label}</span> : null}
    </span>
  );
}
