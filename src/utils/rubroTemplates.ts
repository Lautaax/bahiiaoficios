/**
 * Plantillas inteligentes de descripción por rubro para que los trabajadores de oficios
 * puedan completar su perfil con un solo toque en Bahía Blanca.
 */

const TEMPLATES_BY_KEYWORD: Array<{ keywords: string[]; templates: string[] }> = [
  {
    keywords: ['electric'],
    templates: [
      'Instalaciones eléctricas domiciliarias y comerciales en Bahía Blanca. Armado de tableros, disyuntores, térmicas, iluminación LED y urgencias. Presupuestos sin cargo.',
      'Electricista con experiencia en obras nuevas, recableados, detección de fallas y puesta a tierra. Trabajo prolijo, materiales de primera y garantía escrita.',
      'Reparaciones eléctricas en el día: cortocircuitos, enchufes, llaves, ventiladores y aires. Atención en todos los barrios de Bahía Blanca.'
    ]
  },
  {
    keywords: ['plomer', 'sanitari'],
    templates: [
      'Plomería general en Bahía Blanca: reparación de pérdidas, destapaciones, cambio de griferías, mochilas, tanques y bombas presurizadoras. Presupuesto por WhatsApp.',
      'Instalaciones de agua fría/caliente en termofusión, desagües cloacales y pluviales. Atención rápida en urgencias y trabajos con garantía.',
      'Plomero de confianza para arreglos del hogar y reformas de baños o cocinas. Prolijidad, puntualidad y precios claros en Bahía Blanca.'
    ]
  },
  {
    keywords: ['gasist'],
    templates: [
      'Instalación y reparación de calefactores, termotanques, cocinas y calefones en Bahía Blanca. Detección de pérdidas, limpieza de quemadores y pruebas de hermeticidad.',
      'Gasista especializado en instalaciones domiciliarias, adecuaciones, trámites y mantenimiento preventivo antes del invierno. Trabajo seguro y garantizado.',
      'Service de artefactos a gas y cambio de flexibles/llaves de paso. Atención rápida en Bahía Blanca y alrededores. Consultá sin compromiso.'
    ]
  },
  {
    keywords: ['albañil', 'construc', 'obra'],
    templates: [
      'Albañilería general en Bahía Blanca: revoques, carpetas, colocación de cerámicos/porcelanatos, ampliaciones y reformas de baños y cocinas. Presupuestos detallados.',
      'Construcción tradicional, plateas, paredes, contrapisos y arreglos de humedad. Trabajo serio con mano de obra calificada y cumplimiento de plazos.',
      'Pequeños arreglos y obras integrales: reparación de grietas, medianeras, parrillas y veredas. Presupuesto sin cargo en tu domicilio.'
    ]
  },
  {
    keywords: ['pintor', 'pintura'],
    templates: [
      'Pintura de interiores, exteriores y frentes en Bahía Blanca. Enduido, lijado, tratamiento antihumedad e impermeabilización de techos. Terminación prolija.',
      'Pintor domiciliario y de locales comerciales. Trabajo limpio, protegemos pisos y muebles. Presupuestos por m² o llave en mano.',
      'Renovación de ambientes, aberturas, rejas y revestimientos plásticos (Revear/Tarquini). Consultá disponibilidad por WhatsApp.'
    ]
  },
  {
    keywords: ['aire', 'refriger', 'climati'],
    templates: [
      'Instalación, desinstalación y carga de gas en aires acondicionados split en Bahía Blanca. Limpieza profunda, mantenimiento y reparación de placas.',
      'Técnico en refrigeración y climatización: aires split, heladeras y freezers. Herramientas de vacío profesional y garantía escrita por instalación.',
      'Service de aire acondicionado frío/calor antes del verano e invierno. Atención en el día y presupuestos claros por WhatsApp.'
    ]
  },
  {
    keywords: ['herrer', 'soldad'],
    templates: [
      'Herrería artística y de obra en Bahía Blanca: rejas, portones corredizos/levadizos, pérgolas, parrillas y escaleras a medida. Presupuesto sin cargo.',
      'Reparación de portones, bisagras, cerraduras y trabajos de soldadura a domicilio. Materiales reforzados pensados para el clima y viento de Bahía.',
      'Fabricación a medida de muebles industriales, techos metálicos y estructuras livianas. Entrega e instalación en toda la ciudad.'
    ]
  },
  {
    keywords: ['carpint', 'mueble', 'amoblam'],
    templates: [
      'Carpintería a medida en Bahía Blanca: bajo mesadas, alacenas, placares, vestidores y racks en melamina o madera maciza. Diseños personalizados.',
      'Arreglo de puertas, ventanas, cajones, bisagras y colocación de pisos flotantes o decks. Prolijidad y puntualidad garantizada.',
      'Muebles de cocina y baño a medida con herrajes de primera calidad. Tomamos medidas en tu domicilio y te enviamos presupuesto detallado.'
    ]
  },
  {
    keywords: ['techist', 'techo', 'impermeab'],
    templates: [
      'Reparación de techos de chapa y tejas en Bahía Blanca: sellado de filtraciones, cambio de chapas, zinguería, canaletas y membrana asfáltica o líquida.',
      'Techista con experiencia en refuerzos contra vientos fuertes, aislamiento térmico y colocación de membranas. Revisión y presupuesto sin cargo.',
      'Soluciones definitivas a goteras y humedad en techos y terrazas. Trabajos con materiales de primera y garantía por escrito.'
    ]
  },
  {
    keywords: ['durlock', 'seco', 'yeser'],
    templates: [
      'Construcción en seco y Durlock en Bahía Blanca: cielorrasos, tabiques divisorios, revestimientos antihumedad, muebles y gargantas de luz LED.',
      'Instalador de placas de yeso y aislación térmica/acústica con lana de vidrio. Obra limpia, rápida y terminación lista para pintar.',
      'Reformas de ambientes con Durlock y steel frame. Presupuesto rápido por m² con o sin materiales incluidos.'
    ]
  },
  {
    keywords: ['jardin', 'poda', 'parqu'],
    templates: [
      'Mantenimiento de jardines y parques en Bahía Blanca: corte de césped, desmalezado, poda de árboles y cercos vivos. Limpieza y retiro de ramas.',
      'Diseño de espacios verdes, colocación de panes de césped y sistemas de riego. Abonos mensuales o trabajos por única vez.',
      'Jardinería prolija y puntual en todos los barrios de Bahía Blanca. Consultá por WhatsApp mandando una foto de tu patio.'
    ]
  },
  {
    keywords: ['cerraj'],
    templates: [
      'Cerrajería domiciliaria y del automotor en Bahía Blanca: aperturas sin romper, cambios de combinación, cerraduras de seguridad y copias.',
      'Urgencias de cerrajería las 24 hs. Colocación de cerrojos, trabex, blindex y reparación de cerraduras trabadas. Llegada rápida.',
      'Servicio de cerrajería confiable con precios transparentes antes de realizar el trabajo. Atención en toda la ciudad.'
    ]
  },
  {
    keywords: ['flete', 'mudanz', 'transp'],
    templates: [
      'Fletes y mini mudanzas en Bahía Blanca y la zona. Traslado cuidado de muebles, electrodomésticos y materiales de construcción. Con o sin ayudante.',
      'Servicio de mudanzas locales y viajes programados. Unidad amplia, mantas protectoras y puntualidad asegurada. Presupuesto rápido por WhatsApp.',
      'Retiros en corralones, mueblerías y entregas en el día en toda Bahía Blanca. Tarifas accesibles por viaje o por hora.'
    ]
  },
  {
    keywords: ['arquitect', 'maestro', 'ingenier'],
    templates: [
      'Proyecto, dirección de obra, planos municipales y reformas integrales en Bahía Blanca. Contamos con cuadrilla propia de oficios de confianza.',
      'Asesoramiento técnico, cómputo de materiales, relevamientos y ampliaciones de viviendas o locales comerciales. Primera consulta por WhatsApp.',
      'Diseño funcional, habilitaciones y seguimiento de obra de principio a fin. Presupuestos claros y cumplimiento de plazos.'
    ]
  }
];

export function getDescriptionTemplatesForRubro(rubro?: string): string[] {
  const normalized = (rubro || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (normalized) {
    const match = TEMPLATES_BY_KEYWORD.find(entry =>
      entry.keywords.some(kw => normalized.includes(kw))
    );
    if (match) {
      return match.templates;
    }
  }

  const label = rubro && rubro.trim() ? rubro.trim() : 'servicios y reparaciones';
  return [
    `Especialista en ${label} en Bahía Blanca. Trabajo prolijo, puntual y con presupuestos claros por WhatsApp sin compromiso.`,
    `Realizamos trabajos de ${label} para hogares, consorcios y comercios en todos los barrios de Bahía Blanca. Garantía de satisfacción.`,
    `Atención rápida en ${label}: reparaciones, mantenimiento y proyectos a medida. Consultame por WhatsApp para coordinar una visita.`
  ];
}
