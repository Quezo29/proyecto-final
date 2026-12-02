const cat = {
  camaras: { es: "Cámaras", en: "Cameras" },
  grabadoras: { es: "Grabadoras y mezcladoras", en: "Recorders & mixers" },
  microfonos: { es: "Micrófonos", en: "Microphones" },
  tripodes: { es: "Trípodes", en: "Tripods" },
  luces: { es: "Luces y accesorios", en: "Lights & accessories" },
  monitores: { es: "Monitores", en: "Monitors" },
  vr: { es: "Realidad virtual", en: "Virtual reality" },
  espacios: { es: "Espacios", en: "Spaces" },
};

export const CATEGORIES = cat;

function equipment({ id, name, description, category, image, units, soloProfesores = false, extendedHours = false, popular = false, components = null, gallery = null }) {
  return {
    id,
    kind: "equipment",
    categoryKey: category,
    category: cat[category],
    name,
    description,
    image,
    gallery,
    components,
    soloProfesores,
    extendedHours,
    popular,
    units: units.map((status, index) => ({
      id: `${id}-u${String(index + 1).padStart(2, "0")}`,
      label: `#${String(index + 1).padStart(2, "0")}`,
      status,
    })),
  };
}

function space({ id, name, description, capacity, soloProfesores = false, extendedHours = false, location }) {
  return {
    id,
    kind: "space",
    categoryKey: "espacios",
    category: cat.espacios,
    name,
    description,
    image: null,
    capacity,
    location,
    soloProfesores,
    extendedHours,
    popular: false,
    units: [
      {
        id: `${id}-space`,
        label: "Espacio",
        status: "available",
      },
    ],
  };
}

export const RESOURCES = [
  equipment({
    id: "sony-fs5",
    name: { es: "Cámara Sony PXW-FS5", en: "Sony PXW-FS5 camera" },
    description: {
      es: "Cámara Super 35 mm con lente zoom, baterías y tarjetas. Ideal para rodajes y ejercicios de dirección.",
      en: "Super 35 mm camera with zoom lens, batteries and cards. Ideal for shoots and directing exercises.",
    },
    category: "camaras",
    image: "/catalogo/sony-kit.webp",
    units: ["available", "available", "maintenance"],
    popular: true,
  }),
  equipment({
    id: "sony-z90",
    name: { es: "Kit Sony PXW-Z90V", en: "Sony PXW-Z90V kit" },
    description: {
      es: "Cámara 4K con zoom, trípode y batería de repuesto. Kit listo para cobertura de eventos.",
      en: "4K camera with zoom, tripod and spare battery. A ready-to-go kit for event coverage.",
    },
    category: "camaras",
    image: "/catalogo/sony-kit.webp",
    units: ["available", "available"],
    popular: true,
  }),
  equipment({
    id: "tascam-dr40",
    name: { es: "Grabadora Tascam DR-40", en: "Tascam DR-40 recorder" },
    description: {
      es: "Grabadora con dos entradas XLR y alimentación phantom. Incluye estuche y cable USB.",
      en: "Recorder with two XLR inputs and phantom power. Includes case and USB cable.",
    },
    category: "grabadoras",
    image: "/catalogo/tascam-dr40.webp",
    units: ["available", "available", "available"],
    popular: true,
  }),
  equipment({
    id: "godox-kit",
    name: { es: "Kit Godox Studio", en: "Godox Studio kit" },
    description: {
      es: "Kit completo de iluminación de estudio: dos flashes SK400, softboxes, soportes y trigger inalámbrico. Listo para retrato y producto.",
      en: "Complete studio lighting kit: two SK400 flashes, softboxes, stands and wireless trigger. Ready for portrait and product work.",
    },
    category: "luces",
    image: "/catalogo/godox-kit.webp",
    units: ["available", "available"],
    popular: true,
    components: {
      es: ["2 flashes Godox SK400", "2 softboxes", "2 soportes de luz", "Trigger Godox XT-16", "Maleta de transporte"],
      en: ["2 Godox SK400 flashes", "2 softboxes", "2 light stands", "Godox XT-16 trigger", "Carry case"],
    },
  }),
  equipment({
    id: "sony-kit",
    name: { es: "Kit Sony Cámara", en: "Sony camera kit" },
    description: {
      es: "Kit de producción con cámara Sony, lente zoom, trípode, baterías y tarjetas. Pensado para rodajes de clase y coberturas.",
      en: "Production kit with Sony camera, zoom lens, tripod, batteries and cards. Built for class shoots and coverage.",
    },
    category: "camaras",
    image: "/catalogo/sony-kit.webp",
    units: ["available", "available"],
    popular: true,
    components: {
      es: ["Cámara Sony con lente zoom", "Trípode Manfrotto", "2 baterías y cargador", "2 tarjetas SD", "Bolsa acolchada"],
      en: ["Sony camera with zoom lens", "Manfrotto tripod", "2 batteries and charger", "2 SD cards", "Padded bag"],
    },
  }),
  equipment({
    id: "sony-uwp-d11",
    name: { es: "Micrófono Sony UWP-D11", en: "Sony UWP-D11 microphone" },
    description: {
      es: "Sistema inalámbrico de solapa con receptor y transmisor. Ideal para entrevistas y documental.",
      en: "Wireless lavalier system with receiver and transmitter. Ideal for interviews and documentary.",
    },
    category: "microfonos",
    image: "/catalogo/106109.jpg",
    units: ["available", "available"],
  }),
  equipment({
    id: "boya-lavalier",
    name: { es: "Micrófono Boya lavalier", en: "Boya lavalier microphone" },
    description: {
      es: "Micrófono omnidireccional de solapa, cableado. Incluye adaptador para teléfono.",
      en: "Wired omnidirectional lavalier microphone. Includes phone adapter.",
    },
    category: "microfonos",
    image: "/catalogo/701242.jpg",
    units: ["available", "available"],
  }),
  equipment({
    id: "manfrotto-mvh502a",
    name: { es: "Trípode Manfrotto MVH502A", en: "Manfrotto MVH502A tripod" },
    description: {
      es: "Trípode de video con cabezal fluido y zapata rápida. Soporta hasta 7 kg.",
      en: "Video tripod with fluid head and quick-release plate. Supports up to 7 kg.",
    },
    category: "tripodes",
    image: "/catalogo/tripode.webp",
    units: ["available", "available", "available"],
    popular: true,
  }),
  equipment({
    id: "ikan-f200",
    name: { es: "Luz LED Ikan F200", en: "Ikan F200 LED light" },
    description: {
      es: "Fresnel LED de 200 W con barn doors y cable de poder. Luz continua para set.",
      en: "200 W LED Fresnel with barn doors and power cable. Continuous set lighting.",
    },
    category: "luces",
    image: "/catalogo/212115.jpg",
    units: ["available", "available"],
  }),
  equipment({
    id: "atomos-ninja",
    name: { es: "Monitor Atomos Ninja Flame 7\"", en: "Atomos Ninja Flame 7\" monitor" },
    description: {
      es: "Monitor-grabador 4K HDR con pantalla de 7 pulgadas. Incluye baterías y cargador.",
      en: "4K HDR monitor-recorder with 7-inch screen. Includes batteries and charger.",
    },
    category: "monitores",
    image: "/catalogo/218162.jpg",
    units: ["available", "available"],
  }),
  equipment({
    id: "insta360-x3",
    name: { es: "Cámara Insta360 X3", en: "Insta360 X3 camera" },
    description: {
      es: "Cámara 360° con estabilización y carcasa resistente al agua. Incluye palo selfie.",
      en: "360° camera with stabilization and waterproof housing. Includes selfie stick.",
    },
    category: "camaras",
    image: "/catalogo/2193689.jpg",
    units: ["available"],
  }),
  equipment({
    id: "oculus-quest",
    name: { es: "Kit Meta Quest / Oculus Quest", en: "Meta Quest / Oculus Quest kit" },
    description: {
      es: "Visor con dos controles, cable, cargador y case. Para experiencias inmersivas en clase.",
      en: "Headset with two controllers, cable, charger and case. For immersive classroom experiences.",
    },
    category: "vr",
    image: "/catalogo/oculus-quest.webp",
    units: ["available", "maintenance"],
  }),
  equipment({
    id: "lume-cube",
    name: { es: "Lume Cube", en: "Lume Cube" },
    description: {
      es: "Luz LED compacta con montura y difusor. Útil para entrevistas y producto.",
      en: "Compact LED light with mount and diffuser. Useful for interviews and product shots.",
    },
    category: "luces",
    image: "/catalogo/249033.jpg",
    units: ["available", "available"],
  }),
  equipment({
    id: "onyx-light",
    name: { es: "Kit de luces Onyx 3 puntos", en: "Onyx 3-point light kit" },
    description: {
      es: "Kit de tres luces LED bi-color con soportes y maletas. Iluminación completa de estudio.",
      en: "Three-light bi-color LED kit with stands and cases. Complete studio lighting.",
    },
    category: "luces",
    image: "/catalogo/1252585.jpg",
    units: ["available"],
  }),
  equipment({
    id: "samsung-s21",
    name: { es: "Samsung Galaxy S21 5G", en: "Samsung Galaxy S21 5G" },
    description: {
      es: "Teléfono de prueba para grabación móvil y contenidos verticales. Incluye estabilizador.",
      en: "Test phone for mobile recording and vertical content. Includes gimbal.",
    },
    category: "camaras",
    image: "/catalogo/1166164.jpg",
    units: ["available"],
  }),
  equipment({
    id: "softbox",
    name: { es: "Softbox 2 × 23.6 × 35.4\"", en: "Softbox 2 × 23.6 × 35.4\"" },
    description: {
      es: "Softbox rectangular con difusor y montura. Suaviza la luz en retratos y producto.",
      en: "Rectangular softbox with diffuser and mount. Softens light for portraits and product.",
    },
    category: "luces",
    image: "/catalogo/926912.jpg",
    units: ["available", "available"],
  }),
  equipment({
    id: "godox-trigger",
    name: { es: "Godox XT-16 trigger inalámbrico", en: "Godox XT-16 wireless trigger" },
    description: {
      es: "Transmisor y receptor inalámbrico 2.4G para flash de estudio.",
      en: "2.4G wireless transmitter and receiver for studio flash.",
    },
    category: "luces",
    image: "/catalogo/godox-trigger.webp",
    units: ["available", "available"],
  }),
  equipment({
    id: "godox-sk400",
    name: { es: "Flash Godox SK400 II", en: "Godox SK400 II flash" },
    description: {
      es: "Flash de estudio de 400 Ws con montura Bowens, potenciómetro y modelado LED.",
      en: "400 Ws studio flash with Bowens mount, power dial and LED modeling light.",
    },
    category: "luces",
    image: "/catalogo/godox-flash.webp",
    units: ["available", "maintenance"],
  }),
  equipment({
    id: "tascam-dr05",
    name: { es: "Grabadora Tascam DR-05", en: "Tascam DR-05 recorder" },
    description: {
      es: "Grabadora portátil estéreo con cable USB. Compacta y fácil de operar.",
      en: "Portable stereo recorder with USB cable. Compact and easy to operate.",
    },
    category: "grabadoras",
    image: "/catalogo/305345.jpg",
    units: ["available", "available"],
  }),
  equipment({
    id: "fotometro-spectra",
    name: { es: "Fotómetro Spectra", en: "Spectra light meter" },
    description: {
      es: "Fotómetro digital profesional para medir exposición en set.",
      en: "Professional digital light meter for set exposure readings.",
    },
    category: "luces",
    image: "/catalogo/132247.jpg",
    units: ["available"],
  }),
  equipment({
    id: "led-individual",
    name: { es: "Luz LED individual", en: "Individual LED light" },
    description: {
      es: "Panel LED con soporte y cable de poder. Apoyo de luz para locaciones pequeñas.",
      en: "LED panel with stand and power cable. Fill light for small locations.",
    },
    category: "luces",
    image: "/catalogo/106118.jpg",
    units: ["available", "available"],
  }),
  space({
    id: "estudio-tv",
    name: { es: "Estudio de TV Miguel de Santiago", en: "Miguel de Santiago TV studio" },
    description: {
      es: "Estudio con set, luces, cámaras y control. Reservado para clases y producciones de profesores.",
      en: "Studio with set, lights, cameras and control room. Reserved for classes and faculty productions.",
    },
    capacity: 25,
    soloProfesores: true,
    location: "Bloque A · Piso 2",
  }),
  space({
    id: "estudio-podcast",
    name: { es: "Estudio de Podcast", en: "Podcast studio" },
    description: {
      es: "Cabina insonorizada con cuatro micrófonos, interfaz de audio y monitores.",
      en: "Soundproof booth with four microphones, audio interface and monitors.",
    },
    capacity: 6,
    location: "Bloque A · Piso 1",
  }),
  space({
    id: "sala-editores",
    name: { es: "Sala de Editores", en: "Editors' room" },
    description: {
      es: "Estaciones de edición con monitores calibrados y acceso a almacenamiento compartido.",
      en: "Editing stations with calibrated monitors and shared storage access.",
    },
    capacity: 12,
    soloProfesores: true,
    extendedHours: true,
    location: "Bloque B · Piso 3",
  }),
  space({
    id: "sala-fotografia",
    name: { es: "Sala de Fotografía", en: "Photography room" },
    description: {
      es: "Fondo infinito, luces de estudio y mesas para bodegón. Ideal para retratos y producto.",
      en: "Infinity backdrop, studio lights and product tables. Ideal for portraits and product.",
    },
    capacity: 8,
    location: "Bloque B · Piso 1",
  }),
  space({
    id: "salon-usos",
    name: { es: "Salón de Usos Múltiples", en: "Multipurpose hall" },
    description: {
      es: "Espacio amplio con proyector y sonido para proyecciones, ensayos y presentaciones.",
      en: "Large space with projector and sound for screenings, rehearsals and presentations.",
    },
    capacity: 40,
    location: "Bloque C · Planta baja",
  }),
  space({
    id: "estudio-radio",
    name: { es: "Estudio de Radio", en: "Radio studio" },
    description: {
      es: "Cabina de radio con consola, micrófonos y monitoreo. Requiere inducción previa.",
      en: "Radio booth with console, microphones and monitoring. Prior induction required.",
    },
    capacity: 4,
    soloProfesores: true,
    location: "Bloque A · Piso 1",
  }),
];

// El catálogo base es estático, pero el panel administrativo puede agregar
// recursos o unidades. El store sincroniza esa copia para que las pantallas
// que resuelven un ítem por id vean siempre el inventario vigente.
let runtimeResources = RESOURCES;

export function setRuntimeResources(resources) {
  if (Array.isArray(resources) && resources.length) runtimeResources = resources;
}

export function getResource(id) {
  return runtimeResources.find((resource) => resource.id === id);
}

export function getUnit(resourceId, unitId) {
  const resource = getResource(resourceId);
  return resource?.units.find((unit) => unit.id === unitId);
}

export function pick(value, lang = "es") {
  if (value == null) return "";
  if (typeof value === "string") return value;
  return value[lang] || value.es || "";
}
