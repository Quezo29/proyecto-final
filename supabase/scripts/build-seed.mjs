// Genera supabase/seed.sql a partir del catálogo exportado de EZRentOut
// (docs/catalogo_demo_estudiantes/catalogo_demo.sql) y de los espacios del
// prototipo (client/src/data/catalog.js).
//
//   node supabase/scripts/build-seed.mjs
//
// El SQL resultante usa "on conflict do nothing": volver a ejecutarlo no pisa
// estados de unidades ni ediciones hechas desde el panel de bodega.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const sourcePath = join(root, "docs", "catalogo_demo_estudiantes", "catalogo_demo.sql");
const publicImages = join(root, "client", "public", "catalogo");
const outPath = join(root, "supabase", "seed.sql");

// ------------------------------------------------------------ lectura del SQL
function parseValues(text) {
  const rows = [];
  let i = 0;
  let row = null;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "(" && !row) {
      row = [];
      i += 1;
    } else if (ch === ")" && row) {
      rows.push(row);
      row = null;
      i += 1;
    } else if (!row || /[\s,]/.test(ch)) {
      i += 1;
    } else if (ch === "'") {
      let value = "";
      i += 1;
      while (i < text.length) {
        if (text[i] === "'" && text[i + 1] === "'") {
          value += "'";
          i += 2;
        } else if (text[i] === "'") {
          i += 1;
          break;
        } else {
          value += text[i];
          i += 1;
        }
      }
      row.push(value);
    } else {
      const match = /^[^,)\s]+/.exec(text.slice(i));
      const token = match[0];
      i += token.length;
      if (token === "null") row.push(null);
      else if (token === "true") row.push(true);
      else if (token === "false") row.push(false);
      else row.push(Number(token));
    }
  }
  return rows;
}

function readTable(sql, table) {
  const pattern = new RegExp(`insert into public\\.${table} \\(([^)]*)\\) values\\s*`, "i");
  const match = pattern.exec(sql);
  if (!match) throw new Error(`No se encontró la tabla ${table}`);
  const columns = match[1].split(",").map((column) => column.trim());
  // Los valores terminan en ");" seguido de salto de línea.
  const start = match.index + match[0].length;
  const end = sql.indexOf(");\n", start) + 1;
  return parseValues(sql.slice(start, end)).map((values) =>
    Object.fromEntries(columns.map((column, index) => [column, values[index]]))
  );
}

const sql = readFileSync(sourcePath, "utf8").replace(/\r\n/g, "\n");
const categories = readTable(sql, "categories");
const products = readTable(sql, "products");
const assets = readTable(sql, "assets");
const stockItems = readTable(sql, "stock_items");
const productImages = readTable(sql, "product_images");
const kits = readTable(sql, "kits");
const kitItems = readTable(sql, "kit_items");

// ------------------------------------------------------------ mapeos
// Categorías de EZRentOut → claves que usa la app (filtros e íconos).
const CATEGORY_MAP = {
  camaras: { key: "camaras", en: "Cameras", icon: "camera" },
  "accesorios-de-camara": { key: "accesorios-camara", en: "Camera accessories", icon: "monitor" },
  "accesorios-de-video": { key: "accesorios-video", en: "Video accessories", icon: "box" },
  foto: { key: "foto", en: "Photo", icon: "light" },
  "grabadoras-y-mezcladoras": { key: "grabadoras", en: "Recorders & mixers", icon: "recorder" },
  grip: { key: "grip", en: "Grip", icon: "tripod" },
  interactividad: { key: "vr", en: "Interactivity", icon: "vr" },
  "luces-y-accesorios": { key: "luces", en: "Lights & accessories", icon: "light" },
  mojo: { key: "mojo", en: "MOJO (mobile journalism)", icon: "mic" },
  "medios-interactivos": { key: "medios-interactivos", en: "Interactive media", icon: "monitor" },
  "microfonia-y-accesorios": { key: "microfonos", en: "Microphones & accessories", icon: "mic" },
  tripodes: { key: "tripodes", en: "Tripods", icon: "tripod" },
  optica: { key: "optica", en: "Optics", icon: "camera" },
};

// Fotos editadas del prototipo para productos o kits sin foto publicada.
const IMAGE_FALLBACK = {
  "sk-400-ii-godox": "godox-flash.webp",
  "tripode-manfrotto-mvh500a": "tripode.webp",
  "sony-pxw-z90v": "sony-kit.webp",
  "kit-sony-pxw-z90v-1": "sony-kit.webp",
  "kit-sony-pxw-z90v-2": "sony-kit.webp",
  "kit-godox-foto-estudio-1": "godox-kit.webp",
  "kit-godox-foto-estudio-2": "godox-kit.webp",
  "kit-ikan-onyx-periodismo": "1252585.jpg",
};

const POPULAR = new Set(["sony-pxw-z90v", "tascam-dr-40", "insta360-x3-360-camera", "atomos-ninja-flame-7"]);

function publicImage(file) {
  return file && existsSync(join(publicImages, file)) ? `/catalogo/${file}` : null;
}

function resourceId(slug) {
  return slug.slice(0, 48).replace(/-+$/, "");
}

function cleanText(value) {
  if (!value) return "";
  return value.replace(/^'+/, "").replace(/\s+$/, "").trim();
}

function pad(n) {
  return String(n).padStart(2, "0");
}

// ------------------------------------------------------------ construcción
const categoryRows = categories.map((category, index) => {
  const mapped = CATEGORY_MAP[category.slug];
  if (!mapped) throw new Error(`Categoría sin mapeo: ${category.slug}`);
  return { key: mapped.key, name_es: category.name, name_en: mapped.en, icon: mapped.icon, sort_order: index + 1 };
});
categoryRows.push({ key: "espacios", name_es: "Espacios", name_en: "Spaces", icon: "space", sort_order: 99 });

const categoryById = new Map(categories.map((category) => [category.id, CATEGORY_MAP[category.slug].key]));

const resources = [];
const units = [];
let sortOrder = 0;

for (const product of products) {
  const id = resourceId(product.slug);
  const images = productImages
    .filter((image) => image.product_id === product.id)
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
    .map((image) => publicImage(image.storage_path))
    .filter(Boolean);
  const image = images[0] || publicImage(IMAGE_FALLBACK[product.slug]);
  const description = cleanText(product.description);
  sortOrder += 1;
  resources.push({
    id,
    kind: "equipment",
    category_key: categoryById.get(product.category_id),
    name_es: product.name,
    name_en: product.name,
    description_es: description,
    description_en: description,
    image,
    gallery: images.length > 1 ? images : null,
    components: null,
    capacity: null,
    location: "",
    solo_profesores: false,
    extended_hours: false,
    popular: POPULAR.has(product.slug),
    legacy_id: product.id,
    sort_order: sortOrder,
  });

  let n = 0;
  for (const asset of assets.filter((candidate) => candidate.product_id === product.id)) {
    n += 1;
    units.push({ id: `${id}-u${pad(n)}`, resource_id: id, label: `#${pad(n)}`, status: "available", legacy_id: asset.legacy_id, sort_order: n });
  }
  for (const stock of stockItems.filter((candidate) => candidate.product_id === product.id)) {
    for (let k = 0; k < stock.quantity; k += 1) {
      n += 1;
      units.push({ id: `${id}-u${pad(n)}`, resource_id: id, label: `#${pad(n)}`, status: "available", legacy_id: null, sort_order: n });
    }
  }
}

const productById = new Map(products.map((product) => [product.id, product]));
const KIT_CATEGORY = { 1: "camaras", 2: "camaras", 3: "foto", 4: "foto", 5: "luces" };

for (const kit of kits) {
  const id = resourceId(kit.slug);
  // Suma cantidades del mismo producto (el kit Onyx lista la luz tres veces).
  const counts = new Map();
  for (const item of kitItems.filter((candidate) => candidate.kit_id === kit.id)) {
    counts.set(item.product_id, (counts.get(item.product_id) || 0) + item.quantity);
  }
  const components = [...counts.entries()].map(([productId, quantity]) => {
    const name = productById.get(productId).name;
    return quantity > 1 ? `${quantity} × ${name}` : name;
  });
  const description = cleanText(kit.description) || `Kit de producción con ${components.length} componentes.`;
  sortOrder += 1;
  resources.push({
    id,
    kind: "equipment",
    category_key: KIT_CATEGORY[kit.id] || "camaras",
    name_es: kit.name,
    name_en: kit.name,
    description_es: description,
    description_en: description,
    image: publicImage(kit.image_path) || publicImage(IMAGE_FALLBACK[kit.slug]),
    gallery: null,
    components: { es: components, en: components },
    capacity: null,
    location: "",
    solo_profesores: false,
    extended_hours: false,
    popular: true,
    legacy_id: kit.id,
    sort_order: sortOrder,
  });
  units.push({ id: `${id}-u01`, resource_id: id, label: "#01", status: "available", legacy_id: null, sort_order: 1 });
}

// Espacios: no existen en EZRentOut; se toman del prototipo.
const { RESOURCES } = await import(pathToFileURL(join(root, "client", "src", "data", "catalog.js")).href);
for (const space of RESOURCES.filter((resource) => resource.kind === "space")) {
  sortOrder += 1;
  resources.push({
    id: space.id,
    kind: "space",
    category_key: "espacios",
    name_es: space.name.es,
    name_en: space.name.en,
    description_es: space.description.es,
    description_en: space.description.en,
    image: null,
    gallery: null,
    components: null,
    capacity: space.capacity ?? null,
    location: space.location || "",
    solo_profesores: Boolean(space.soloProfesores),
    extended_hours: Boolean(space.extendedHours),
    popular: false,
    legacy_id: null,
    sort_order: sortOrder,
  });
  units.push({ id: `${space.id}-space`, resource_id: space.id, label: "Espacio", status: "available", legacy_id: null, sort_order: 1 });
}

// ------------------------------------------------------------ salida SQL
function literal(value) {
  if (value === null || value === undefined) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return String(value);
  if (typeof value === "object") return `${literal(JSON.stringify(value))}::jsonb`;
  const text = String(value);
  // Los saltos de línea van escapados (E'...\n...') para que cada fila quede
  // en una sola línea: así el SQL se puede pegar o teclear sin alterarse.
  if (/[\n\r]/.test(text)) {
    const escaped = text.replace(/\\/g, "\\\\").replace(/'/g, "''").replace(/\r?\n/g, "\\n").replace(/\r/g, "\\n");
    return `E'${escaped}'`;
  }
  return `'${text.replace(/'/g, "''")}'`;
}

function insert(table, rows, conflict) {
  const columns = Object.keys(rows[0]);
  const values = rows.map((row) => `(${columns.map((column) => literal(row[column])).join(", ")})`).join(",\n");
  return `insert into public.${table} (${columns.join(", ")}) values\n${values}\non conflict (${conflict}) do nothing;\n`;
}

const output = `-- =====================================================================
-- COCOA Reserva · catálogo inicial
-- Generado por supabase/scripts/build-seed.mjs a partir del catálogo de
-- EZRentOut (docs/catalogo_demo_estudiantes) y los espacios del prototipo.
-- Ejecútalo después de schema.sql. No pisa datos existentes.
-- ${resources.length} recursos · ${units.length} unidades · ${categoryRows.length} categorías
-- =====================================================================

begin;

${insert("resource_categories", categoryRows, "key")}
${insert("resources", resources, "id")}
${insert("resource_units", units, "id")}
commit;
`;

writeFileSync(outPath, output);
console.log(`seed.sql: ${resources.length} recursos, ${units.length} unidades, ${categoryRows.length} categorías`);
