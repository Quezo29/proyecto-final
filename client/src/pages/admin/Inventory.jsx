import React, { useMemo, useState } from "react";
import { useStore } from "../../lib/store";
import { useI18n } from "../../lib/useI18n";
import { CATEGORIES, pick } from "../../data/catalog";
import { validateRange } from "../../lib/dates";
import { getResourceAvailability } from "../../lib/availability";
import Icon from "../../components/Icon";
import { Field, Input, Modal, ResourceImage, Select, useToast } from "../../components/ui";

const UNIT_STATUSES = [
  { value: "available", label: "Disponible" },
  { value: "maintenance", label: "En mantenimiento" },
  { value: "damaged", label: "Dañado" },
  { value: "lost", label: "Extraviado" },
];

function emptyForm(kind = "equipment") {
  return {
    kind,
    nameEs: "",
    nameEn: "",
    categoryKey: kind === "space" ? "espacios" : "camaras",
    descriptionEs: "",
    descriptionEn: "",
    units: 1,
    capacity: 8,
    location: "",
    soloProfesores: false,
    extendedHours: false,
  };
}

export default function Inventory() {
  const { state, setUnitStatus, addUnit, addResource, updateResource } = useStore();
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const [tab, setTab] = useState("equipment");
  const [search, setSearch] = useState("");
  const [unitResourceId, setUnitResourceId] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addKind, setAddKind] = useState("equipment");
  const [editResource, setEditResource] = useState(null);
  const [form, setForm] = useState(emptyForm("equipment"));
  const [formErrors, setFormErrors] = useState({});

  const unitResource = useMemo(
    () => state.resources.find((resource) => resource.id === unitResourceId) || null,
    [state.resources, unitResourceId]
  );

  const validation = validateRange(state.draftRange, lang);
  const range = validation.valid ? validation : null;

  const resources = useMemo(() => {
    const term = search.trim().toLowerCase();
    return state.resources
      .filter((resource) => resource.kind === tab)
      .filter((resource) => {
        if (!term) return true;
        return `${resource.name.es} ${resource.name.en} ${resource.category.es}`.toLowerCase().includes(term);
      });
  }, [state.resources, tab, search]);

  function openAdd() {
    setAddKind(tab);
    setForm(emptyForm(tab));
    setFormErrors({});
    setAddOpen(true);
  }

  function openEdit(resource) {
    setEditResource(resource);
    setForm({
      kind: resource.kind,
      nameEs: resource.name.es,
      nameEn: resource.name.en,
      categoryKey: resource.categoryKey,
      descriptionEs: resource.description.es,
      descriptionEn: resource.description.en,
      units: resource.units.length,
      capacity: resource.capacity || 8,
      location: resource.location || "",
      soloProfesores: resource.soloProfesores,
      extendedHours: resource.extendedHours,
    });
    setFormErrors({});
  }

  function validateForm() {
    const errors = {};
    if (!form.nameEs.trim()) errors.nameEs = t("Este campo es obligatorio.");
    if (!form.nameEn.trim()) errors.nameEn = t("Este campo es obligatorio.");
    if (!form.descriptionEs.trim()) errors.descriptionEs = t("Este campo es obligatorio.");
    setFormErrors(errors);
    return !Object.keys(errors).length;
  }

  function submitAdd() {
    if (!validateForm()) return;
    const result = addResource(form);
    if (!result.ok) {
      toast(t("Ocurrió un error. Inténtalo de nuevo."), "error");
      return;
    }
    toast(t("Recurso creado."));
    setAddOpen(false);
  }

  function submitEdit() {
    if (!validateForm()) return;
    updateResource(editResource.id, form);
    toast(t("Recurso actualizado."));
    setEditResource(null);
  }

  function toggle(resource, field) {
    updateResource(resource.id, { [field]: !resource[field] });
    toast(t("Recurso actualizado."));
  }

  return (
    <div className="f-admin-page">
      <div className="f-admin-title">
        <div>
          <h1>{t("Inventario y espacios")}</h1>
          <p>{t("Estados de unidades, permisos y horarios extendidos.")}</p>
        </div>
        <button type="button" className="f-btn f-btn-black" onClick={openAdd}>
          <Icon name="plus" size={17} />
          {t(tab === "equipment" ? "Agregar equipo" : "Agregar espacio")}
        </button>
      </div>

      <div className="f-filter-bar">
        <button type="button" className={`f-chip ${tab === "equipment" ? "is-active" : ""}`} onClick={() => setTab("equipment")}>
          {t("Equipos")} ({state.resources.filter((resource) => resource.kind === "equipment").length})
        </button>
        <button type="button" className={`f-chip ${tab === "space" ? "is-active" : ""}`} onClick={() => setTab("space")}>
          {t("Espacios")} ({state.resources.filter((resource) => resource.kind === "space").length})
        </button>
        <div className="f-catalog-search" style={{ marginLeft: "auto" }}>
          <Icon name="search" size={15} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("Buscar en inventario")}
            aria-label={t("Buscar en inventario")}
          />
        </div>
      </div>

      {resources.length ? (
        <div className="f-inventory-grid">
          {resources.map((resource) => {
            const availability = range
              ? getResourceAvailability(resource, range, state.orders, { includeHidden: true })
              : { availableCount: 0, total: resource.units.length };
            return (
              <article className="f-card f-inventory-card" key={resource.id}>
                <span className="f-inventory-img"><ResourceImage resource={resource} /></span>
                <div className="f-inventory-body">
                  <h3>{pick(resource.name, lang)}</h3>
                  <p>
                    {pick(resource.category, lang)} · {t("{available} de {total} disponibles", {
                      available: availability.availableCount,
                      total: availability.total,
                    })}
                  </p>

                  <div className="f-unit-pills">
                    {resource.units.map((unit) => (
                      <button
                        key={unit.id}
                        type="button"
                        className={`f-unit-pill ${
                          unit.status === "maintenance" ? "is-maintenance" : ["damaged", "lost"].includes(unit.status) ? "is-broken" : ""
                        }`}
                        onClick={() => setUnitResourceId(resource.id)}
                        title={unit.status}
                      >
                        {unit.label}
                      </button>
                    ))}
                  </div>

                  <div className="f-toggle-row">
                    <button
                      type="button"
                      className={`f-toggle ${resource.soloProfesores ? "is-on" : ""}`}
                      onClick={() => toggle(resource, "soloProfesores")}
                      aria-pressed={Boolean(resource.soloProfesores)}
                    >
                      <Icon name="shield" size={12} />
                      {t("Solo profesores")}
                    </button>
                    <button
                      type="button"
                      className={`f-toggle ${resource.extendedHours ? "is-on" : ""}`}
                      onClick={() => toggle(resource, "extendedHours")}
                      aria-pressed={Boolean(resource.extendedHours)}
                    >
                      <Icon name="clock" size={12} />
                      {t("Hasta 04:00")}
                    </button>
                    <button type="button" className="f-toggle" onClick={() => openEdit(resource)}>
                      <Icon name="edit" size={12} />
                      {t("Editar")}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="f-card f-empty-panel">{t("No hay recursos con esos filtros.")}</div>
      )}

      <Modal
        open={Boolean(unitResource)}
        onClose={() => setUnitResourceId(null)}
        title={unitResource ? pick(unitResource.name, lang) : ""}
        description={t("Cambia el estado de cada unidad. Una unidad en mantenimiento es visible pero no reservable.")}
        size="lg"
        footer={
          <>
            {unitResource?.kind === "equipment" ? (
              <button
                type="button"
                className="f-btn f-btn-outline"
                onClick={() => {
                  const result = addUnit(unitResource.id);
                  if (result.ok) toast(t("Unidad agregada al modelo."));
                }}
              >
                <Icon name="plus" size={16} />
                {t("Agregar unidad")}
              </button>
            ) : null}
            <button type="button" className="f-btn f-btn-black" onClick={() => setUnitResourceId(null)}>{t("Cerrar")}</button>
          </>
        }
      >
        {unitResource ? (
          <div style={{ display: "grid", gap: 10 }}>
            {unitResource.units.map((unit) => (
              <div
                key={unit.id}
                style={{ display: "flex", alignItems: "center", gap: 12, padding: 10, border: "1px solid var(--f-line)", borderRadius: 10 }}
              >
                <span className="f-mono" style={{ minWidth: 38, fontWeight: 700 }}>{unit.label}</span>
                <select
                  className="f-input"
                  style={{ minHeight: 38, maxWidth: 200 }}
                  value={unit.status}
                  onChange={(event) => {
                    const result = setUnitStatus(unitResource.id, unit.id, event.target.value);
                    if (!result.ok) toast(t("No se puede cambiar el estado de una unidad con reservas activas."), "error");
                    else toast(t("Estado de la unidad actualizado."));
                  }}
                >
                  {UNIT_STATUSES.map((option) => (
                    <option key={option.value} value={option.value}>{t(option.label)}</option>
                  ))}
                </select>
                <span className="f-status" style={{ marginLeft: "auto" }}>{t(UNIT_STATUSES.find((option) => option.value === unit.status)?.label || unit.status)}</span>
              </div>
            ))}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={t(addKind === "space" ? "Agregar espacio" : "Agregar equipo")}
        size="lg"
        footer={
          <>
            <button type="button" className="f-btn f-btn-outline" onClick={() => setAddOpen(false)}>{t("Cancelar")}</button>
            <button type="button" className="f-btn f-btn-red" onClick={submitAdd}>{t(addKind === "space" ? "Crear espacio" : "Crear equipo")}</button>
          </>
        }
      >
        <ResourceForm
          form={form}
          setForm={setForm}
          errors={formErrors}
          kind={addKind}
          setKind={(kind) => {
            setAddKind(kind);
            setForm((prev) => ({ ...prev, kind, categoryKey: kind === "space" ? "espacios" : prev.categoryKey === "espacios" ? "camaras" : prev.categoryKey }));
          }}
          t={t}
          lang={lang}
        />
      </Modal>

      <Modal
        open={Boolean(editResource)}
        onClose={() => setEditResource(null)}
        title={t("Editar recurso")}
        size="lg"
        footer={
          <>
            <button type="button" className="f-btn f-btn-outline" onClick={() => setEditResource(null)}>{t("Cancelar")}</button>
            <button type="button" className="f-btn f-btn-red" onClick={submitEdit}>{t("Guardar recurso")}</button>
          </>
        }
      >
        <ResourceForm form={form} setForm={setForm} errors={formErrors} kind={form.kind} setKind={(kind) => setForm((prev) => ({ ...prev, kind }))} t={t} lang={lang} editing />
      </Modal>
    </div>
  );
}

function ResourceForm({ form, setForm, errors, kind, setKind, t, lang, editing = false }) {
  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }
  const categoryOptions = Object.entries(CATEGORIES).filter(([key]) => key !== "espacios");

  return (
    <div className="resource-form">
      <div className="resource-form-row">
        <Field label={t("Tipo de recurso")} htmlFor="resource-kind">
          <Select id="resource-kind" value={kind} onChange={(event) => setKind(event.target.value)} disabled={editing}>
            <option value="equipment">{t("Equipo")}</option>
            <option value="space">{t("Espacio")}</option>
          </Select>
        </Field>
        <Field label={t("Categoría")} htmlFor="resource-category">
          <Select id="resource-category" value={form.categoryKey} onChange={(event) => update("categoryKey", event.target.value)}>
            {categoryOptions.map(([key, value]) => (
              <option key={key} value={key}>{pick(value, lang)}</option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="resource-form-row">
        <Field label={t("Nombre en español")} htmlFor="resource-name-es" error={errors.nameEs} required={t("Obligatorio")}>
          <Input id="resource-name-es" value={form.nameEs} onChange={(event) => update("nameEs", event.target.value)} />
        </Field>
        <Field label={t("Nombre en inglés")} htmlFor="resource-name-en" error={errors.nameEn} required={t("Obligatorio")}>
          <Input id="resource-name-en" value={form.nameEn} onChange={(event) => update("nameEn", event.target.value)} />
        </Field>
      </div>
      <Field label={t("Descripción en español")} htmlFor="resource-desc-es" error={errors.descriptionEs} required={t("Obligatorio")}>
        <textarea id="resource-desc-es" className="input textarea" rows={3} value={form.descriptionEs} onChange={(event) => update("descriptionEs", event.target.value)} />
      </Field>
      <Field label={t("Descripción en inglés")} htmlFor="resource-desc-en">
        <textarea id="resource-desc-en" className="input textarea" rows={2} value={form.descriptionEn} onChange={(event) => update("descriptionEn", event.target.value)} />
      </Field>
      <div className="resource-form-row">
        {kind === "equipment" ? (
          <Field label={t("Cantidad de unidades")} htmlFor="resource-units">
            <Input id="resource-units" type="number" min="1" max="99" value={form.units} onChange={(event) => update("units", event.target.value)} />
          </Field>
        ) : (
          <>
            <Field label={t("Capacidad (personas)")} htmlFor="resource-capacity">
              <Input id="resource-capacity" type="number" min="1" max="200" value={form.capacity} onChange={(event) => update("capacity", event.target.value)} />
            </Field>
            <Field label={t("Ubicación física")} htmlFor="resource-location">
              <Input id="resource-location" value={form.location} onChange={(event) => update("location", event.target.value)} />
            </Field>
          </>
        )}
      </div>
      <div className="resource-form-checks">
        <label className="checkbox-label">
          <input type="checkbox" checked={form.soloProfesores} onChange={(event) => update("soloProfesores", event.target.checked)} />
          <span>{t("Solo profesores")}</span>
        </label>
        <label className="checkbox-label">
          <input type="checkbox" checked={form.extendedHours} onChange={(event) => update("extendedHours", event.target.checked)} />
          <span>{t("Horario extendido hasta las 04:00")}</span>
        </label>
      </div>
    </div>
  );
}
