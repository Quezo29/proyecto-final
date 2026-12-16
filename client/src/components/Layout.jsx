import React, { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../lib/store";
import { useI18n } from "../lib/useI18n";
import Icon from "./Icon";
import { Avatar, ConfirmDialog, useToast } from "./ui";

// Aviso cuando Supabase rechaza un cambio (permisos, conexión). Los datos ya
// se recargaron desde la base de datos al mostrarse.
function SyncNotice() {
  const { syncError, clearSyncError } = useStore();
  const { t } = useI18n();
  if (!syncError) return null;
  return (
    <div className="f-sync-notice" role="alert">
      <Icon name="alert" size={17} />
      <span>
        <strong>{t("No se guardó el último cambio.")}</strong> {syncError}
      </span>
      <button type="button" onClick={clearSyncError} aria-label={t("Cerrar")}>
        <Icon name="x" size={16} />
      </button>
    </div>
  );
}

function LanguageSwitch({ dark = false }) {
  const { state, setLang } = useStore();
  return (
    <div className={`f-lang ${dark ? "is-dark" : ""}`} role="group" aria-label="Idioma">
      <button
        type="button"
        className={state.lang === "es" ? "is-active" : ""}
        onClick={() => setLang("es")}
        aria-pressed={state.lang === "es"}
      >
        ES
      </button>
      <button
        type="button"
        className={state.lang === "en" ? "is-active" : ""}
        onClick={() => setLang("en")}
        aria-pressed={state.lang === "en"}
      >
        EN
      </button>
    </div>
  );
}

function AccountMenu({ dark = false, showRole = false }) {
  const { currentUser, logout, switchView, resetDemo, state, remote } = useStore();
  const { t } = useI18n();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function onClick(event) {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (!currentUser) return null;

  return (
    <div className={`f-account ${dark ? "is-dark" : ""}`} ref={ref}>
      <button type="button" className="f-account-button" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        <Avatar name={currentUser.name} size="sm" />
        <span className="f-account-name">
          {showRole ? `${currentUser.name} (${t("Admin")})` : currentUser.name.split(" ")[0]}
        </span>
        <Icon name="chevronDown" size={15} />
      </button>
      {open ? (
        <div className="f-account-menu">
          <div className="f-account-head">
            <Avatar name={currentUser.name} />
            <div>
              <strong>{currentUser.name}</strong>
              <span>{currentUser.email}</span>
            </div>
          </div>
          <div className="f-account-role">
            {t(currentUser.role === "admin" ? "Administrador" : currentUser.role === "professor" ? "Profesor" : "Estudiante")}
          </div>
          <div className="f-account-divider" />
          {/* Solo quien inició sesión como administrador puede alternar vistas. */}
          {state.session.adminId ? (
            <button
              type="button"
              className="f-account-item"
              onClick={() => {
                setOpen(false);
                if (state.session.view === "student") {
                  switchView("admin");
                  navigate("/admin");
                } else {
                  switchView("student");
                  navigate("/inicio");
                }
              }}
            >
              <Icon name={state.session.view === "student" ? "shield" : "user"} size={17} />
              {state.session.view === "student"
                ? t("Volver a administración")
                : remote
                  ? t("Ver como estudiante")
                  : t("Ver como estudiante (demo)")}
            </button>
          ) : null}
          {/* Con Supabase los datos son reales: no se pueden restablecer desde aquí. */}
          {remote ? null : (
            <button
              type="button"
              className="f-account-item"
              onClick={() => {
                setOpen(false);
                setConfirmReset(true);
              }}
            >
              <Icon name="refresh" size={17} />
              {t("Restablecer datos de demostración")}
            </button>
          )}
          <div className="f-account-divider" />
          <button
            type="button"
            className="f-account-item is-danger"
            onClick={() => {
              setOpen(false);
              logout();
              navigate("/login");
            }}
          >
            <Icon name="logout" size={17} />
            {t("Cerrar sesión")}
          </button>
        </div>
      ) : null}
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemo();
          setConfirmReset(false);
          setOpen(false);
          toast(t("Datos restablecidos."));
          navigate("/login");
        }}
        title={t("¿Restablecer todos los datos del prototipo?")}
        text={t("Se perderán las reservas, usuarios y cambios que hayas hecho.")}
        confirmLabel={t("Sí, restablecer")}
        tone="danger"
      />
    </div>
  );
}

function StudentHeader() {
  const { state } = useStore();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const cartCount = state.cart.items.length;
  const inCatalog = location.pathname.startsWith("/catalogo");

  return (
    <header className="f-header">
      <div className="f-header-inner">
        <button type="button" className="f-logo" onClick={() => navigate("/inicio")}>
          COCOA Reserva
        </button>
        <nav className="f-nav" aria-label={t("Secciones de estudiante")}>
          <NavLink to="/inicio" className={({ isActive }) => (isActive ? "is-active" : "")}>
            {t("Inicio")}
          </NavLink>
          <NavLink to="/catalogo" className={({ isActive }) => (isActive || inCatalog ? "is-active" : "")}>
            {t("Reservar kits y catálogo")}
          </NavLink>
          <NavLink to="/mis-reservas" className={({ isActive }) => (isActive ? "is-active" : "")}>
            {t("Mis reservas")}
          </NavLink>
        </nav>
        <div className="f-header-actions">
          <LanguageSwitch dark />
          <button
            type="button"
            className="f-cart-button"
            onClick={() => navigate("/carrito")}
            aria-label={`${t("Abrir carrito")}, ${t(cartCount === 1 ? "{n} ítem" : "{n} ítems", { n: cartCount })}`}
          >
            <Icon name="cart" size={20} />
            {cartCount ? <span className="f-cart-badge">{cartCount}</span> : null}
          </button>
          <AccountMenu dark />
        </div>
      </div>
    </header>
  );
}

export function StudentLayout() {
  const { t } = useI18n();
  const { remote } = useStore();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  return (
    <div className="f-app">
      <a className="skip-link" href="#main-content">{t("Saltar al contenido")}</a>
      <StudentHeader />
      <SyncNotice />
      <main id="main-content" className="f-main">
        <Outlet />
      </main>
      <footer className="f-footer">
        <div className="f-container f-footer-inner">
          <span>
            <strong>COCOA Reserva</strong> ·{" "}
            {remote
              ? t("Reservas de equipos y espacios")
              : `${t("Prototipo interactivo")} · ${t("Sin autenticación, correos ni reservas reales")}`}
          </span>
          <span>Bodega COCOA · USFQ</span>
        </div>
      </footer>
    </div>
  );
}

const ADMIN_TABS = [
  { to: "/admin/solicitudes", label: "Solicitudes de reserva" },
  { to: "/admin/inventario", label: "Inventario y espacios" },
  { to: "/admin/usuarios", label: "Usuarios e incidentes" },
  { to: "/admin/reportes", label: "Reportes y feriados" },
];

function AdminHeader() {
  const { state } = useStore();
  const { t } = useI18n();
  const navigate = useNavigate();
  const pendingCount = state.orders.filter((order) => order.status === "pending").length;

  return (
    <header className="f-admin-header">
      <div className="f-container f-admin-head-inner">
        <button type="button" className="f-admin-brand" onClick={() => navigate("/admin/solicitudes")}>
          <span className="f-admin-logo"><span>COCOA</span> Reserva</span>
          <span className="f-admin-sub">{t("Panel Administrativo · Bodega COCOA · Lun–Vie 08:30–17:20")}</span>
        </button>
        <div className="f-admin-actions">
          <LanguageSwitch />
          {pendingCount ? <span className="f-pending-count">{pendingCount}</span> : null}
          <AccountMenu showRole />
        </div>
      </div>
      <nav className="f-container f-admin-tabs" aria-label={t("Secciones administrativas")}>
        {ADMIN_TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) => (isActive ? "f-admin-tab is-active" : "f-admin-tab")}
          >
            {t(tab.label)}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}

export function AdminLayout() {
  const { t } = useI18n();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  return (
    <div className="f-app f-app-admin">
      <a className="skip-link" href="#admin-main">{t("Saltar al contenido")}</a>
      <AdminHeader />
      <SyncNotice />
      <main id="admin-main" className="f-main f-admin-main">
        <Outlet />
      </main>
    </div>
  );
}
