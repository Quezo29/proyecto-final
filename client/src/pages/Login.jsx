import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DEMO_PASSWORD, useStore } from "../lib/store";
import { useI18n } from "../lib/useI18n";
import Icon from "../components/Icon";
import { useToast } from "../components/ui";

export default function Login() {
  const { currentUser, login, demoLogin, state, setLang, remote } = useStore();
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const navigate = useNavigate();
  // Con Supabase cada persona usa su propia cuenta: los campos empiezan vacíos.
  const [email, setEmail] = useState(remote ? "" : "rquezada@estud.usfq.edu.ec");
  const [password, setPassword] = useState(remote ? "" : DEMO_PASSWORD);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      navigate(currentUser.role === "admin" && state.session.view === "admin" ? "/admin/solicitudes" : "/inicio", { replace: true });
    }
  }, [currentUser, navigate, state.session.view]);

  function signedIn(user) {
    navigate(user.role === "admin" ? "/admin/solicitudes" : "/inicio", { replace: true });
  }

  function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    const nextErrors = {};
    if (!email.trim()) nextErrors.email = t("Este campo es obligatorio.");
    if (!password) nextErrors.password = t("Escribe una contraseña.");
    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      return;
    }
    setLoading(true);
    window.setTimeout(async () => {
      const result = await login({ email, password });
      setLoading(false);
      if (!result.ok) {
        if (result.error === "email") {
          setError(t("Usa tu correo institucional @estud.usfq.edu.ec o @usfq.edu.ec."));
        } else if (result.error === "password") {
          setFieldErrors({ password: t("Contraseña incorrecta.") });
        } else if (result.error === "credentials") {
          setError(t("Correo o contraseña incorrectos."));
        } else if (result.error === "unconfirmed") {
          setError(t("Tu cuenta aún no está confirmada. Contacta a Bodega COCOA."));
        } else if (result.error === "no-profile") {
          setError(t("Tu cuenta no tiene perfil en COCOA Reserva. Contacta a Bodega COCOA."));
        } else if (result.error === "network") {
          setError(t("No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo."));
        } else if (result.error === "not-found") {
          setError(t("No encontramos una cuenta activa con ese correo. Usa el acceso de demostración."));
        } else {
          setError(t("Ocurrió un error. Inténtalo de nuevo."));
        }
        return;
      }
      toast(t("Bienvenido") + `, ${result.user.name.split(" ")[0]}.`);
      signedIn(result.user);
    }, 300);
  }

  function handleDemo(role) {
    const result = demoLogin(role);
    if (!result.ok) return;
    toast(t("Acceso de demostración") + ` · ${role === "admin" ? t("Administrador") : t("Estudiante")}`);
    signedIn(result.user);
  }

  return (
    <div className="f-login">
      <div className="f-login-card">
        <div className="f-login-brand">
          <span className="f-login-logo">COCOA Reserva</span>
          <div className="f-lang" role="group" aria-label="Idioma">
            <button type="button" className={lang === "es" ? "is-active" : ""} onClick={() => setLang("es")} aria-pressed={lang === "es"}>ES</button>
            <button type="button" className={lang === "en" ? "is-active" : ""} onClick={() => setLang("en")} aria-pressed={lang === "en"}>EN</button>
          </div>
        </div>

        <h1>{t("Acceso a Bodega COCOA")}</h1>
        <p className="f-login-sub">
          {t("Ingresa con tu correo institucional para reservar equipos y espacios de la bodega.")}
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <label className="f-field">
            <span>{t("Correo institucional")}</span>
            <input
              type="email"
              autoComplete="email"
              placeholder="nombre@estud.usfq.edu.ec"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
            />
            {fieldErrors.email ? <p className="f-field-error">{fieldErrors.email}</p> : null}
          </label>

          <label className="f-field">
            <span>{t("Contraseña")}</span>
            <div style={{ position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                style={{ paddingRight: 44 }}
                aria-invalid={Boolean(fieldErrors.password)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? t("Ocultar contraseña") : t("Mostrar contraseña")}
                style={{
                  position: "absolute",
                  top: 0,
                  right: 0,
                  height: "100%",
                  width: 42,
                  border: 0,
                  background: "transparent",
                  color: "var(--f-muted)"
                }}
              >
                <Icon name="eye" size={18} />
              </button>
            </div>
            {fieldErrors.password ? <p className="f-field-error">{fieldErrors.password}</p> : null}
            {remote ? null : <small>{t("Contraseña de demostración: {password}", { password: DEMO_PASSWORD })}</small>}
          </label>

          <div className="f-login-row">
            <span>{remote ? t("Las cuentas las crea Bodega COCOA") : t("Prototipo con datos de demostración")}</span>
            <button
              type="button"
              onClick={() =>
                toast(
                  remote
                    ? t("Pide a Bodega COCOA que restablezca tu contraseña.")
                    : t("Recuperación de acceso simulada. Usa el acceso de demostración."),
                  "info"
                )
              }
            >
              {t("Recuperar acceso")}
            </button>
          </div>

          {error ? (
            <div className="f-login-error" role="alert">
              <Icon name="alert" size={17} />
              <span>{error}</span>
            </div>
          ) : null}

          <button type="submit" className="f-btn f-btn-red f-btn-lg f-btn-block" disabled={loading}>
            {loading ? t("Ingresando…") : t("Ingresar")}
          </button>
        </form>

        {remote ? null : (
          <>
        <div className="f-login-divider">{t("Acceso de demostración")}</div>
        <div className="f-login-demo">
          <button type="button" className="f-btn f-btn-outline" onClick={() => handleDemo("student")}>
            <Icon name="user" size={17} />
            {t("Entrar como estudiante")}
          </button>
          <button type="button" className="f-btn f-btn-outline" onClick={() => handleDemo("admin")}>
            <Icon name="shield" size={17} />
            {t("Entrar como administrador")}
          </button>
        </div>
          </>
        )}

        <p className="f-login-legal">
          {remote
            ? t("Bodega COCOA · Universidad San Francisco de Quito")
            : t("Prototipo interactivo · Sin autenticación, correos ni reservas reales")}
        </p>
      </div>
    </div>
  );
}
