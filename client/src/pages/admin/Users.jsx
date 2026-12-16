import React, { useMemo, useState } from "react";
import { useStore } from "../../lib/store";
import { useI18n } from "../../lib/useI18n";
import { formatDateTime, formatTimeRange, todayISO } from "../../lib/dates";
import Icon from "../../components/Icon";
import {
  Avatar,
  ConfirmDialog,
  Field,
  Input,
  Modal,
  ReliabilityBar,
  Select,
  useToast,
} from "../../components/ui";

const ROLE_LABELS = { student: "Estudiante", professor: "Profesor", admin: "Administrador" };
const INCIDENT_LABELS = { retraso: "Retraso", danio: "Daño", extraviado: "Extravío" };

function emptyUserForm(role = "student") {
  return { name: "", email: "", password: "", role, semester: 1, subjects: "", usageLevel: "Medio" };
}

export default function AdminUsers() {
  const { state, currentUser, addUser, updateUser, addIncident, blockUser, unblockUser, remote } = useStore();
  const [savingUser, setSavingUser] = useState(false);
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(emptyUserForm());
  const [formErrors, setFormErrors] = useState({});
  const [blockTarget, setBlockTarget] = useState(null);
  const [incidentOpen, setIncidentOpen] = useState(false);
  const [incident, setIncident] = useState({ type: "retraso", note: "", points: 10 });
  const [incidentError, setIncidentError] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return state.users
      .filter((user) => (filter === "all" ? true : user.role === filter))
      .filter((user) => {
        if (!term) return true;
        return `${user.name} ${user.email}`.toLowerCase().includes(term);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [state.users, filter, search]);

  const counts = {
    all: state.users.length,
    student: state.users.filter((user) => user.role === "student").length,
    professor: state.users.filter((user) => user.role === "professor").length,
    admin: state.users.filter((user) => user.role === "admin").length,
  };

  const selectedUser = selected ? state.users.find((user) => user.id === selected.id) || selected : null;
  const selectedOrders = selectedUser
    ? state.orders
        .filter((order) => order.userId === selectedUser.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    : [];

  function blocked(user) {
    return user.blockedUntil && user.blockedUntil >= todayISO();
  }

  function openCreate() {
    setEditingUser(null);
    setForm(emptyUserForm());
    setFormErrors({});
    setFormOpen(true);
  }

  function openEdit(user) {
    setEditingUser(user);
    setForm({
      name: user.name,
      email: user.email,
      role: user.role,
      semester: user.semester || 1,
      subjects: (user.subjects || []).join(", "),
      usageLevel: user.usageLevel || "Medio",
    });
    setFormErrors({});
    setFormOpen(true);
  }

  function validateForm() {
    const errors = {};
    if (!form.name.trim()) errors.name = t("El nombre es obligatorio.");
    if (!form.email.trim()) errors.email = t("El correo es obligatorio.");
    else if (!/^[^@\s]+@(estud\.usfq\.edu\.ec|usfq\.edu\.ec)$/i.test(form.email.trim())) {
      errors.email = t("Usa un correo @estud.usfq.edu.ec o @usfq.edu.ec.");
    }
    // Con Supabase bodega fija una contraseña temporal para la cuenta nueva.
    if (remote && !editingUser && form.password.length < 8) {
      errors.password = t("La contraseña temporal debe tener al menos 8 caracteres.");
    }
    if (form.role === "student") {
      const semester = Number(form.semester);
      if (!Number.isFinite(semester) || semester < 1 || semester > 12) {
        errors.semester = t("El semestre debe ser un número entre 1 y 12.");
      }
    }
    setFormErrors(errors);
    return !Object.keys(errors).length;
  }

  async function submitForm() {
    if (savingUser || !validateForm()) return;
    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      role: form.role,
      semester: form.role === "student" ? Number(form.semester) : null,
      subjects: form.role === "admin" ? [] : form.subjects.split(",").map((item) => item.trim()).filter(Boolean),
      usageLevel: form.usageLevel,
    };
    if (editingUser) {
      const result = updateUser(editingUser.id, payload);
      if (!result.ok) {
        if (result.error === "duplicate") setFormErrors({ email: t("Correo ya registrado.") });
        else setFormErrors({ email: t("Usa un correo @estud.usfq.edu.ec o @usfq.edu.ec.") });
        return;
      }
      toast(t("Usuario actualizado."));
    } else {
      setSavingUser(true);
      const result = await addUser(remote ? { ...payload, password: form.password } : payload);
      setSavingUser(false);
      if (!result.ok) {
        if (result.error === "duplicate") setFormErrors({ email: t("Correo ya registrado.") });
        else if (result.error === "name") setFormErrors({ name: t("El nombre es obligatorio.") });
        else if (result.error === "password") setFormErrors({ password: t("La contraseña temporal debe tener al menos 8 caracteres.") });
        else if (result.error === "email") setFormErrors({ email: t("Usa un correo @estud.usfq.edu.ec o @usfq.edu.ec.") });
        else if (result.error === "auth") toast(t("Tu sesión ya no es válida. Vuelve a iniciar sesión e inténtalo de nuevo."), "error");
        else if (result.error === "function-missing") toast(t("Falta desplegar la función admin-create-user en Supabase. Crea la cuenta desde el panel de Supabase."), "error");
        else toast(t("No se pudo crear la cuenta. Inténtalo de nuevo."), "error");
        return;
      }
      toast(t("Usuario creado."));
    }
    setFormOpen(false);
  }

  function confirmBlock() {
    if (!blockTarget) return;
    const result = blockUser(blockTarget.id, 14);
    setBlockTarget(null);
    if (!result.ok) {
      if (result.error === "admin") toast(t("No puedes bloquear a un administrador."), "error");
      else toast(t("Ocurrió un error. Inténtalo de nuevo."), "error");
      return;
    }
    toast(t("Cuenta bloqueada por 2 semanas."));
  }

  function submitIncident() {
    if (!selectedUser) return;
    if (!incident.note.trim()) {
      setIncidentError(t("Este campo es obligatorio."));
      return;
    }
    addIncident(selectedUser.id, {
      type: incident.type,
      note: incident.note,
      points: Number(incident.points) || 10,
    });
    setIncidentOpen(false);
    setIncident({ type: "retraso", note: "", points: 10 });
    setIncidentError("");
    toast(t("Incidente registrado. La confiabilidad se actualizó."));
  }

  return (
    <div className="f-admin-page">
      <div className="f-admin-title">
        <div>
          <h1>{t("Usuarios e incidentes")}</h1>
          <p>{t("Perfiles académicos, confiabilidad y bloqueos de 14 días.")}</p>
        </div>
        <button type="button" className="f-btn f-btn-black" onClick={openCreate}>
          <Icon name="plus" size={17} />
          {t("Crear usuario")}
        </button>
      </div>

      <div className="f-filter-bar">
        {[
          { value: "all", label: "Todos" },
          { value: "student", label: "Estudiantes" },
          { value: "professor", label: "Profesores" },
          { value: "admin", label: "Administradores" },
        ].map((item) => (
          <button
            key={item.value}
            type="button"
            className={`f-chip ${filter === item.value ? "is-active" : ""}`}
            onClick={() => setFilter(item.value)}
          >
            {t(item.label)} ({counts[item.value]})
          </button>
        ))}
        <div className="f-catalog-search" style={{ marginLeft: "auto" }}>
          <Icon name="search" size={15} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("Nombre o correo")}
            aria-label={t("Nombre o correo")}
          />
        </div>
      </div>

      {filtered.length ? (
        <div className="f-users-grid">
          {filtered.map((user) => (
            <article className="f-card f-user-card" key={user.id}>
              <div className="f-user-card-head">
                <Avatar name={user.name} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
                {blocked(user) ? <Icon name="lock" size={16} /> : null}
              </div>
              <div className="f-user-meta">
                <span className="f-status">{t(ROLE_LABELS[user.role])}</span>
                {user.role === "student" ? <span className="f-status">{t("Semestre {n}", { n: user.semester })}</span> : null}
                {blocked(user) ? <span className="f-status is-reserved">{t("Bloqueada")}</span> : null}
              </div>
              <div className="f-user-stats">
                <div>
                  <span>{t("Confiabilidad")}</span>
                  <strong>{user.reliability}%</strong>
                </div>
                <div>
                  <span>{t("Incidentes")}</span>
                  <strong>{user.incidents.length}</strong>
                </div>
                <div>
                  <span>{t("Reservas")}</span>
                  <strong>{state.orders.filter((order) => order.userId === user.id).length}</strong>
                </div>
              </div>
              <div className="f-user-actions">
                <button type="button" className="f-btn f-btn-outline f-btn-sm" onClick={() => setSelected(user)}>
                  {t("Ver detalle")}
                </button>
                <button type="button" className="f-btn f-btn-ghost f-btn-sm" onClick={() => openEdit(user)}>
                  {t("Editar")}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="f-card f-empty-panel">{t("No hay usuarios con esos filtros.")}</div>
      )}

      <Modal
        open={Boolean(selectedUser)}
        onClose={() => setSelected(null)}
        title={selectedUser?.name || ""}
        description={selectedUser?.email || ""}
        size="lg"
        footer={
          <>
            <button type="button" className="f-btn f-btn-outline" onClick={() => setSelected(null)}>{t("Cerrar")}</button>
            {selectedUser ? (
              <button type="button" className="f-btn f-btn-black" onClick={() => openEdit(selectedUser)}>{t("Editar usuario")}</button>
            ) : null}
          </>
        }
      >
        {selectedUser ? (
          <div className="user-detail">
            <div className="user-detail-top">
              <Avatar name={selectedUser.name} size="lg" />
              <div className="user-detail-id">
                <span className="f-status">{t(ROLE_LABELS[selectedUser.role])}</span>
                <span>{t("Nivel de uso")}: <strong>{t(selectedUser.usageLevel || "—")}</strong></span>
                {selectedUser.role === "student" ? <span>{t("Semestre")}: <strong>{selectedUser.semester}</strong></span> : null}
              </div>
            </div>

            {selectedUser.role !== "admin" ? (
              <>
                <div className="user-detail-stats">
                  <div>
                    <span>{t("Confiabilidad")}</span>
                    <ReliabilityBar value={selectedUser.reliability} />
                  </div>
                  <div>
                    <span>{t("Incidentes")}</span>
                    <strong>{selectedUser.incidents.length}</strong>
                  </div>
                  <div>
                    <span>{t("Bloqueo")}</span>
                    {blocked(selectedUser) ? (
                      <strong className="text-danger">{t("Hasta {date}", { date: selectedUser.blockedUntil })}</strong>
                    ) : (
                      <strong>{t("Sin bloqueo")}</strong>
                    )}
                  </div>
                </div>

                <div className="user-detail-actions">
                  <button type="button" className="f-btn f-btn-outline f-btn-sm" onClick={() => { setIncidentOpen(true); setIncidentError(""); }}>
                    <Icon name="alert" size={15} />
                    {t("Registrar incidente")}
                  </button>
                  {blocked(selectedUser) ? (
                    <button type="button" className="f-btn f-btn-outline f-btn-sm" onClick={() => { unblockUser(selectedUser.id); toast(t("Cuenta desbloqueada.")); }}>
                      <Icon name="unlock" size={15} />
                      {t("Desbloquear")}
                    </button>
                  ) : (
                    <button type="button" className="f-btn f-btn-red f-btn-sm" onClick={() => setBlockTarget(selectedUser)}>
                      <Icon name="lock" size={15} />
                      {t("Bloquear 14 días")}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="user-admin-note">
                <Icon name="shield" size={18} />
                <p>{t("Los administradores no tienen semestre ni materias.")}</p>
              </div>
            )}

            {selectedUser.role !== "admin" && selectedUser.subjects?.length ? (
              <div className="user-detail-section">
                <span className="filter-label">{t("Materias")}</span>
                <p>{selectedUser.subjects.join(" · ")}</p>
              </div>
            ) : null}

            <div className="user-detail-section">
              <span className="filter-label">{t("Reservas recientes")}</span>
              {selectedOrders.length ? (
                <ul style={{ display: "grid", gap: 6 }}>
                  {selectedOrders.slice(0, 4).map((order) => (
                    <li key={order.id} style={{ fontSize: 12 }}>
                      <strong className="f-mono">{order.id}</strong> · {formatTimeRange(order.fromDate, order.fromTime, order.toDate, order.toTime, lang)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>{t("Sin reservas.")}</p>
              )}
            </div>

            {selectedUser.incidents?.length ? (
              <div className="user-detail-section">
                <span className="filter-label">{t("Historial de incidentes")}</span>
                <ul style={{ display: "grid", gap: 8 }}>
                  {selectedUser.incidents.map((item) => (
                    <li key={item.id} style={{ fontSize: 12 }}>
                      <strong>{t(INCIDENT_LABELS[item.type] || item.type)}</strong>
                      <span> · {formatDateTime(item.at, lang)}</span>
                      <p style={{ margin: "2px 0 0", color: "var(--f-muted)" }}>{item.note}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={incidentOpen}
        onClose={() => setIncidentOpen(false)}
        title={t("Registrar incidente")}
        description={selectedUser ? t("Se descontarán puntos de confiabilidad a {name}.", { name: selectedUser.name }) : ""}
        size="sm"
        footer={
          <>
            <button type="button" className="f-btn f-btn-outline" onClick={() => setIncidentOpen(false)}>{t("Cancelar")}</button>
            <button type="button" className="f-btn f-btn-red" onClick={submitIncident}>{t("Registrar")}</button>
          </>
        }
      >
        <label className="f-field">
          <span>{t("Tipo de incidente")}</span>
          <select value={incident.type} onChange={(event) => setIncident((prev) => ({ ...prev, type: event.target.value }))}>
            {Object.entries(INCIDENT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{t(label)}</option>
            ))}
          </select>
        </label>
        <label className="f-field">
          <span>{t("Nota")}</span>
          <textarea rows={3} value={incident.note} onChange={(event) => setIncident((prev) => ({ ...prev, note: event.target.value }))} />
        </label>
        <label className="f-field">
          <span>{t("Puntos a descontar")}</span>
          <input type="number" min="1" max="50" value={incident.points} onChange={(event) => setIncident((prev) => ({ ...prev, points: event.target.value }))} />
        </label>
        {incidentError ? <p className="f-inline-error">{incidentError}</p> : null}
      </Modal>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={t(editingUser ? "Editar usuario" : "Crear cuenta")}
        description={t("Solo se permiten correos institucionales @usfq.edu.ec.")}
        size="md"
        footer={
          <>
            <button type="button" className="f-btn f-btn-outline" onClick={() => setFormOpen(false)}>{t("Cancelar")}</button>
            <button type="button" className="f-btn f-btn-red" onClick={submitForm} disabled={savingUser}>
              {savingUser ? t("Creando cuenta…") : t(editingUser ? "Guardar usuario" : "Crear usuario")}
            </button>
          </>
        }
      >
        <div className="resource-form">
          <div className="resource-form-row">
            <Field label={t("Nombre completo")} htmlFor="user-name" error={formErrors.name} required={t("Obligatorio")}>
              <Input id="user-name" value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} />
            </Field>
            <Field label={t("Correo institucional")} htmlFor="user-email" error={formErrors.email} required={t("Obligatorio")}>
              {/* Con Supabase el correo es el usuario de acceso: no se cambia desde aquí. */}
              <Input
                id="user-email"
                type="email"
                value={form.email}
                disabled={Boolean(remote && editingUser)}
                onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              />
            </Field>
          </div>
          {remote && !editingUser ? (
            <Field
              label={t("Contraseña temporal")}
              htmlFor="user-password"
              error={formErrors.password}
              hint={t("Compártela con la persona; podrá usarla para ingresar.")}
              required={t("Obligatorio")}
            >
              <Input
                id="user-password"
                type="text"
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              />
            </Field>
          ) : null}
          <div className="resource-form-row">
            <Field label={t("Rol")} htmlFor="user-role">
              <Select id="user-role" value={form.role} onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value }))} disabled={Boolean(editingUser && editingUser.id === currentUser?.id)}>
                <option value="student">{t("Estudiante")}</option>
                <option value="professor">{t("Profesor")}</option>
                <option value="admin">{t("Administrador")}</option>
              </Select>
            </Field>
            {form.role === "student" ? (
              <Field label={t("Semestre")} htmlFor="user-semester" error={formErrors.semester}>
                <Input id="user-semester" type="number" min="1" max="12" value={form.semester} onChange={(event) => setForm((prev) => ({ ...prev, semester: event.target.value }))} />
              </Field>
            ) : (
              <Field label={t("Nivel de uso")} htmlFor="user-usage">
                <Select id="user-usage" value={form.usageLevel} onChange={(event) => setForm((prev) => ({ ...prev, usageLevel: event.target.value }))}>
                  <option value="Bajo">{t("Bajo")}</option>
                  <option value="Medio">{t("Medio")}</option>
                  <option value="Alto">{t("Alto")}</option>
                </Select>
              </Field>
            )}
          </div>
          {form.role !== "admin" ? (
            <Field label={t("Materias (separadas por coma)")} htmlFor="user-subjects">
              <Input id="user-subjects" value={form.subjects} onChange={(event) => setForm((prev) => ({ ...prev, subjects: event.target.value }))} placeholder={t("Ej. Fotografía, Documental")} />
            </Field>
          ) : null}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(blockTarget)}
        onClose={() => setBlockTarget(null)}
        onConfirm={confirmBlock}
        title={t("¿Bloquear la cuenta por 14 días?")}
        text={blockTarget ? t("{name} no podrá crear nuevas reservas hasta la fecha indicada.", { name: blockTarget.name }) : ""}
        confirmLabel={t("Sí, bloquear")}
        tone="danger"
      />
    </div>
  );
}
