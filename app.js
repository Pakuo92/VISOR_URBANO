

// ─── INFO EN PANEL LATERAL DERECHO ──────────────────────────────
// La información de los polígonos ya no se muestra en popup flotante:
// se despliega en la sección "Información del polígono" del panel derecho.
function mostrarInfoEnPanel(secciones) {
  const cont = document.getElementById('panel-info');
  if (!cont) return;
  const visibles = secciones.filter(s => s && s.visible !== false);
  if (!visibles.length) return;
  // Asegurar que el panel derecho esté abierto
  const panel = document.getElementById('panel');
  if (panel && panel.classList.contains('collapsed')) {
    panel.classList.remove('collapsed');
    const btn = document.getElementById('btn-toggle-panel');
    if (btn) btn.innerHTML = '&#9654;';
    setTimeout(() => map.invalidateSize(), 400);
  }
  cont.innerHTML = '<table class="pi-table">' + visibles.map(s => `
    <tr><td colspan="2" style="background:${s.color};color:#fff;font-weight:700;font-size:.85em;padding:.32em .55em;text-shadow:-1px -1px 0 rgba(0,0,0,0.6),1px -1px 0 rgba(0,0,0,0.6),-1px 1px 0 rgba(0,0,0,0.6),1px 1px 0 rgba(0,0,0,0.6);">${s.titulo}</td></tr>
    ${s.html || '<tr><td colspan="2" style="color:#a0aec0;font-style:italic;padding:.4em .55em">Sin atributos</td></tr>'}
  `).join('') + '</table>';
  cont.scrollTop = 0;
}

function mostrarPopupUniversal(latlng, titulo, color, rows) {
  mostrarInfoEnPanel([{ titulo, color, html: rows }]);
}

// Popup con dos secciones: colonias arriba, zonificación abajo
function mostrarPopupDoble(latlng, secA, secB) {
  mostrarInfoEnPanel([secA, secB]);
}

function mostrarPopupTriple(latlng, secA, secB, secC) {
  mostrarInfoEnPanel([secA, secB, secC]);
}

function cerrarPopupUniversal() {
  document.getElementById('popup-universal').style.display = 'none';
  document.getElementById('pu-header').style.display = '';
  // Limpiar panel de información lateral
  const pinfo = document.getElementById('panel-info');
  if (pinfo) pinfo.innerHTML = '<div id="panel-info-vacio">Activa una capa y haz clic en un polígono del mapa para ver su información aquí.</div>';
  window._lastZmbtNomZonif = null;
  window._pupLatLng = null;
  // Quitar selección cyan de capas Leaflet
  if (window._selLyr && window._selStyle) {
    try {
      window._selLyr.setStyle(window._selStyle);
      if (window._selLyr.redraw) window._selLyr.redraw();
    } catch(_){}
    window._selLyr = null; window._selStyle = null;
  }
  // Quitar selección cyan de predios MapLibre
  if (typeof _ml !== 'undefined' && _ml && _ml.getLayer && _ml.getLayer('predios-sel'))
    _ml.setFilter('predios-sel', ['==','gid',-1]);
  // Quitar selección cyan de todas las capas MapLibre
  if (typeof _mlZ !== 'undefined' && _mlZ) {
    if(_mlZ.getLayer && _mlZ.getLayer('zonif-sel-fill'))    _mlZ.setFilter('zonif-sel-fill',    ['==','gid',-1]);
    if(_mlZ.getLayer && _mlZ.getLayer('zonif-sel-line'))    _mlZ.setFilter('zonif-sel-line',    ['==','gid',-1]);
    if(_mlZ.getLayer && _mlZ.getLayer('zmbt-sel-fill'))     _mlZ.setFilter('zmbt-sel-fill',     ['==','gid',-1]);
    if(_mlZ.getLayer && _mlZ.getLayer('zmbt-sel-line'))     _mlZ.setFilter('zmbt-sel-line',     ['==','gid',-1]);
    if(_mlZ.getLayer && _mlZ.getLayer('colonias-sel'))      _mlZ.setFilter('colonias-sel',      ['==','gid',-1]);
    if(_mlZ.getLayer && _mlZ.getLayer('delegaciones-sel'))  _mlZ.setFilter('delegaciones-sel',  ['==','gid',-1]);
  }
}

// ─────────────────────────────────────────────────────────────
//  CONFIGURACIÓN
// ─────────────────────────────────────────────────────────────
const PAGE_SIZE        = 2000;  // Límite real de Supabase REST

const CAPAS = [
  { tabla: 'colonias',                tipo: 'polygon', label: 'Fraccionamientos' },
  { tabla: 'condominios',             tipo: 'polygon', label: 'Condominios' },
  { tabla: 'delegaciones',            tipo: 'polygon', label: 'Delegaciones' },
  { tabla: 'zonificacion',            tipo: 'polygon', label: 'Zonificación' },
  { tabla: 'zonificacion ppdu zmbt 2018', tipo: 'polygon', label: 'Zonificación ZMBT' },
];

const COLORES = ['#ff9e17', '#e77148', '#2b83ba', '#00ffe5', '#8338ec'];

// ─────────────────────────────────────────────────────────────
//  SIMBOLOGÍA
// ─────────────────────────────────────────────────────────────

function getColoniasStyle()      { return { color: 'transparent', weight: 0, fillColor: 'transparent', fillOpacity: 0.01, fill: true }; }
function getCondominiosStyle()   { return { color: '#e1238c', weight: 1.2, fillColor: '#e1238c', fillOpacity: 0.08 }; }
function getDelegacionesStyle()  { return { color: 'transparent', weight: 0, fillColor: 'transparent', fillOpacity: 0.01, fill: true }; }
function getEscurrimientosStyle(){ return { color: '#00ffe5', weight: 2.5, opacity: 1 }; }

const CURVAS_RANGOS = [
  { min: 1790, max: 1980, color: '#2b83ba' },
  { min: 1980, max: 2090, color: '#64abb0' },
  { min: 2090, max: 2170, color: '#9dd3a6' },
  { min: 2170, max: 2260, color: '#c7e8ad' },
  { min: 2260, max: 2330, color: '#ecf7b9' },
  { min: 2330, max: 2354, color: '#ffedaa' },
  { min: 2354, max: 2380, color: '#fec980' },
  { min: 2380, max: 2430, color: '#f99d59' },
  { min: 2430, max: 2550, color: '#e85b3b' },
  { min: 2550, max: 2760, color: '#d7191c' },
];
function getCurvasColor(contour) {
  const val = parseFloat(contour);
  for (const r of CURVAS_RANGOS) if (val >= r.min && val <= r.max) return r.color;
  return '#2b83ba';
}
function getCurvasStyle(feature) {
  return { color: getCurvasColor(feature.properties?.contour), weight: 1.2, opacity: 1 };
}


// ── COMPATIBILIDAD DE USOS DE SUELO ──────────────────────────────
// Fuente: Tabla de Compatibilidad de Usos de Suelo (documento oficial).
// Las claves del mismo grupo comparten idénticos usos permitidos.
const COMPAT_USOS = {
  'CS-MAt': {
    'CS — Comercio y Servicios': {
      'Vivienda': 'Habitacional plurifamiliar.',
      'Educación': 'Guarderías, jardines de niños, preescolar, estancia infantil, escuelas primarias, secundarias, técnicas y telesecundarias, preparatorias, vocacionales, bachilleratos técnicos, escuelas de capacitación, educación semi-presencial y academias, politécnicos, sistemas tecnológicos, universidades, escuelas normales, centros de estudios de postgrado y semi presencial, centros y laboratorios de investigación, oficinas con servicios de educación virtual o a distancia, jardines botánicos, observatorios, zoológicos y acuarios, galerías de arte, centros de exposiciones temporales, museos y planetarios, centros procesadores de información y centros de información, bibliotecas, hemerotecas y ludotecas.',
      'Salud': 'Consultorios para odontólogos, oftalmólogos, quiroprácticos, nutriólogos, psicólogos y médicos en general; consultorios de atención de adicciones, planificación familiar, terapia ocupacional y del habla y laboratorios de análisis clínicos; medicina alternativa, centros de rehabilitación de alcohólicos y adicciones, clínicas para el tratamiento en adicciones y/o trastornos de salud mental, centro de acuaterapia, centros de salud, clínicas de emergencia y clínicas generales, clínicas ambulatorias, clínicas de cuidado corporal, centros de tomas de muestra para análisis clínicos con o sin laboratorio y centro médico, hospital general, de urgencias, de especialidades, hospital psiquiátrico, centros de hemodiálisis, tratamiento de quimioterapia y radioterapia, centro de tratamiento de enfermedades crónicas.',
      'Comercio': 'Venta o renta de ropa y calzado, mercerías y boneterías, artículos domésticos y de limpieza, libros o revistas, artículos fotográficos y de copiado, productos homeopáticos, artesanías, cuadros y marcos, artículos religiosos, venta de muebles, mueblerías, venta de artículos musicales e instrumentos musicales, artículos para fiestas, papelerías y fotocopias, juguetería, útiles escolares, de oficina y de dibujo, venta de artículos impresos, lotería y pronósticos deportivos, deportes, equipos para excursionismo, artículos de plástico y desechables, joyerías y relojerías, paneles solares y sus complementos, venta de productos de limpieza por medios automatizados, pinturas y tlapalería, tapicerías, cortinas, malla sombras, regalos, florería, ferreterías, venta de carbón, farmacias, boticas, medicina alternativa y/o tradicional, perfumerías y cosméticos, instrumental médico, concentradores de oxígeno, venta de tanques de oxígeno medicinal e industria, frutas y legumbres, venta de pan y pasteles, misceláneas sin venta de bebidas alcohólicas, carnicerías, pollerías y pescaderías, rosticerías y venta de tamales, lecherías, cremerías, embutidos y salchichonerías, huevo al menudeo, paleterías, neverías y dulcerías, cocina económica (solo para llevar), venta de agua a granel purificada por medios automatizados, venta de granos, semillas, forrajes, chiles y molinos de nixtamal, depósito de venta de bebidas no alcohólicas, viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles, tienda abarrotes, misceláneas, vinaterías, depósitos de cerveza, tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), tiendas de artículos sexuales para adultos, compraventa de material de desperdicios no industriales susceptibles de reciclaje (únicamente separación), instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial; tiendas de autoservicio, plazas comerciales, centros comerciales y tiendas departamentales con o sin venta de bebidas alcohólicas; supermercados de venta y distribución con o sin venta de bebidas alcohólicas a través de medios digitales.',
      'Servicios': 'Lavanderías, tintorerías y planchadurías, sastrerías, talleres de reparación de ropa y calzado, estudio y laboratorio fotográfico, impresión digital y tatuajes, sala de belleza, peluquerías, estéticas, barbería con venta de productos afines con o sin venta de alimentos y bebidas no alcohólicas, spa, tratamientos estéticos, centros de bronceado, centros de masaje, sanitarios públicos, regaderas, sauna y salas de vapor, servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, mantenimiento y servicios de inmuebles, taller de reparación de electrodomésticos y electrónicos, servicios y/o taller de impresión.',
      'Alimentos Preparados': 'Restaurantes, cafeterías y venta de alimentos con servicio en el auto (sin venta de bebidas alcohólicas), venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental; loncherías, fondas, cafeterías, taquerías o restaurantes con venta de bebidas alcohólicas con o sin música en vivo; vinatería y charcutería con o sin venta de alimentos con o sin degustación; preparación de alimentos para servicios de banquetes.',
      'Alojamiento': 'Albergues, hostales, casas de huéspedes, hoteles, moteles.',
      'Entretenimiento': 'Auditorios, teatros, cines, salas de concierto, cinetecas, autocinemas, centros de entretenimiento tecnológicos, circos, arenas para eventos culturales y/o artísticos, espacios de entretenimiento de videojuegos y/o realidad virtual, centros culturales, casa de cultura, centros de convenciones, teatros al aire libre y ferias; cantinas, bares, cervecerías, pulquerías, mezcalerías, centro botanero sin música en vivo y/o ambiental; cantinas, bares, cervecerías, pulquerías, mezcalerías, karaokes con música en vivo y/o ambiental; centros nocturnos y discotecas; casino, locales de captación de apuestas y juegos de azar; salones de baile; banquetes, eventos, fiestas y fiestas infantiles (con o sin consumo de bebidas alcohólicas); clubes sociales; salones de usos múltiples con o sin venta y/o consumo de bebidas alcohólicas; centros comunitarios.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra; taller de reparación de maquinaria para la construcción; venta de albercas, productos y/o equipos para albercas.',
      'Vehículos': 'Venta, renta y distribución de vehículos, motocicletas y maquinaria ligera; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios para vehículos, motocicletas y bicicletas sin taller de reparación; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios con taller de reparación; venta de refacciones y accesorios para la industria y el comercio; renta y venta de maquinaria y vehículos pesados (grúas, trascabos, plantas de soldar, plantas de luz, bombas industriales y motobombas); taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados (debiendo incluir la zona de taller, reparaciones y maniobras al interior del predio); autolavado, estética automotriz; centros de carga de vehículos eléctricos; estaciones de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Asistencia': 'Instalaciones de asistencia, centros de integración, asociaciones de protección, orfanatos, asilos de ancianos, casa de día para adultos mayores y casa de cuna, estancias para adultos mayores, estancias para personas neurodivergentes y/o diversidad funcional, estancia para personas con problemas visuales, auditivos y enfermedades crónicas.',
      'Asistencia Animal': 'Veterinarias, estéticas caninas (salones de corte), dispensarios veterinarios, farmacias veterinarias, tiendas de animales y accesorios para animales, clínicas veterinarias sin hospitalización ni albergue, hospitales veterinarios, centros antirrábicos y de cuarentena para animales, estancias para animales y albergues para animales, centros de adiestramiento canino sin albergue.',
      'Recreación y Deportes': 'Club campestre y club de golf, parque de diversiones o atracciones, instalaciones para espectáculos deportivos (arenas, estadios, hipódromos, autódromos, galgódromos, plazas de toros, lienzos charros e instalaciones para jaripeos), canchas deportivas, albercas, escuelas de natación, balnearios, centros deportivos, pistas de patinaje, práctica de golf y squash, parques públicos y sus instalaciones deportivas y recreativas, campo de gotcha y campos de tiro, campo de práctica de golf, parque temático, pista de kartismo y go karts, muros de escalada y salón de trampolines, salón de entretenimiento y destreza de actividades físicas, salas de gimnasia, gimnasio, acondicionamiento físico, danza y actividades físicas, salones de yoga, tai chi y meditación; boliche, billar y juegos de mesa sin venta y/o consumo de bebidas alcohólicas; boliche, billar y juegos de mesa con venta y/o consumo de bebidas alcohólicas; juegos electrónicos, máquinas de videojuegos, entretenimiento (juegos de habilidades y/o destreza, no de azar); embarcadero y espacios para actividades acuáticas; plazas públicas y explanadas.',
      'Administración': 'Oficinas de instituciones de asistencia; oficinas y despachos de servicios profesionales, de consultoría, notariales, jurídicos, aduanales, financieros, contables, auditoría; agencias matrimoniales, de viajes, noticias, publicidad, relaciones públicas, cobranzas, colocación y administración de personal; oficinas de gobierno en general, de organismos gremiales y organizaciones civiles, políticas, culturales, deportivas, recreativas y religiosas; oficinas gubernamentales, diplomáticas y consulares; sucursales bancarias, casa de empeño, casa de cambio y casa de bolsa; cajeros automáticos; mini bodega de almacenamiento de artículos no perecederos con oficina.',
      'Almacenamiento y Abasto': 'Bodegas de acopio de productos no perecederos (con o sin oficinas), central o mercado de abastos, mercado o tianguis.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía; agencia de correos, telégrafos y teléfonos; centrales telefónicas y/o de telecomunicación con o sin servicio al público; estación de radio o TV sin auditorio; estación de radio o TV con auditorio; estudios cinematográficos, audiovisuales, musicales, digitales y de grabación.',
      'Transporte': 'Terminales de carga y descarga con o sin oficinas, servicio de báscula, servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos, encierro y mantenimiento de vehículos, pensiones de automóviles (corralón) y patio de maniobras, helipuertos, estaciones de transporte intermodal.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, tribunales y juzgados, central de emergencias y estación de ambulancias.',
      'Infraestructura': 'Generadores de energía eléctrica limpia (eólica, fotovoltaica, hidráulica).',
      'Microindustria': 'Producción artesanal y microindustrial de alimentos (tortillerías, panadería, repostería y pastelería); imprenta; talleres de herrería, maderería, cancelería, vidriería, ebanistería, talabartería, tapicería, tornos (reparación), suajados, carpintería, soldadura y artículos de aluminio; confección de prendas de vestir, calzado y bolsas (sastrería, casas de moda); elaboración de piezas de joyería y orfebrería y labrado.',
      'Industria en General': 'Edición e impresión de periódicos, revistas y libros; corrección de estilo y composición tipográfica; encuadernación; producción de fotograbados, clichés, placas tipográficas, placas de offset y litografía; sellos metálicos y de goma; materiales para fotocomposición a nivel microindustrial o artesanal; fotolito.',
      'Instalaciones Religiosas': 'Templos y lugares para el culto, seminarios y conventos.',
      'Mortuorio': 'Cementerios, crematorios, agencias de inhumación con crematorio, mausoleos y criptas, velatorios y agencias funerarias.',
      'Equipamiento': 'Terminales y estaciones de autobuses foráneos (con servicios anexos), venta de gasolina, diésel, biodiésel y gas L.P., gas natural y mixtos para vehículos con o sin servicios anexos.',
      'Agropecuario': 'Viveros e invernaderos para producción de plantas, vegetales, pastos y árboles frutales; huertas, viñedos con o sin servicio de restaurante y/o área de degustación; huertos, hortalizas, granjas, recolección y venta de productos y actividades turísticas.',
    },
  },
  'CS-At': {
    'CS — Comercio y Servicios': {
      'Vivienda': 'Habitacional plurifamiliar.',
      'Educación': 'Guarderías, jardines de niños, preescolar, estancia infantil, escuelas primarias, secundarias, técnicas y telesecundarias, preparatorias, vocacionales, bachilleratos técnicos, escuelas de capacitación, educación semi-presencial y academias, politécnicos, sistemas tecnológicos, universidades, escuelas normales, centros de estudios de postgrado y semi presencial, centros y laboratorios de investigación, oficinas con servicios de educación virtual o a distancia, jardines botánicos, observatorios, zoológicos y acuarios, galerías de arte, centros de exposiciones temporales, museos y planetarios, centros procesadores de información y centros de información, bibliotecas, hemerotecas y ludotecas.',
      'Salud': 'Consultorios para odontólogos, oftalmólogos, quiroprácticos, nutriólogos, psicólogos y médicos en general; consultorios de atención de adicciones, planificación familiar, terapia ocupacional y del habla y laboratorios de análisis clínicos; medicina alternativa, centros de rehabilitación de alcohólicos y adicciones, clínicas para el tratamiento en adicciones y/o trastornos de salud mental, centro de acuaterapia, centros de salud, clínicas de emergencia y clínicas generales, clínicas ambulatorias, clínicas de cuidado corporal, centros de tomas de muestra para análisis clínicos con o sin laboratorio y centro médico, hospital general, de urgencias, de especialidades, hospital psiquiátrico, centros de hemodiálisis, tratamiento de quimioterapia y radioterapia, centro de tratamiento de enfermedades crónicas.',
      'Comercio': 'Venta o renta de ropa y calzado, mercerías y boneterías, artículos domésticos y de limpieza, libros o revistas, artículos fotográficos y de copiado, productos homeopáticos, artesanías, cuadros y marcos, artículos religiosos, venta de muebles, mueblerías, venta de artículos musicales e instrumentos musicales, artículos para fiestas, papelerías y fotocopias, juguetería, útiles escolares, de oficina y de dibujo, venta de artículos impresos, lotería y pronósticos deportivos, deportes, equipos para excursionismo, artículos de plástico y desechables, joyerías y relojerías, paneles solares y sus complementos, venta de productos de limpieza por medios automatizados, pinturas y tlapalería, tapicerías, cortinas, malla sombras, regalos, florería, ferreterías, venta de carbón, farmacias, boticas, medicina alternativa y/o tradicional, perfumerías y cosméticos, instrumental médico, concentradores de oxígeno, venta de tanques de oxígeno medicinal e industria, frutas y legumbres, venta de pan y pasteles, misceláneas sin venta de bebidas alcohólicas, carnicerías, pollerías y pescaderías, rosticerías y venta de tamales, lecherías, cremerías, embutidos y salchichonerías, huevo al menudeo, paleterías, neverías y dulcerías, cocina económica (solo para llevar), venta de agua a granel purificada por medios automatizados, venta de granos, semillas, forrajes, chiles y molinos de nixtamal, depósito de venta de bebidas no alcohólicas, viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles, tienda abarrotes, misceláneas, vinaterías, depósitos de cerveza, tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), tiendas de artículos sexuales para adultos, compraventa de material de desperdicios no industriales susceptibles de reciclaje (únicamente separación), instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial; tiendas de autoservicio, plazas comerciales, centros comerciales y tiendas departamentales con o sin venta de bebidas alcohólicas; supermercados de venta y distribución con o sin venta de bebidas alcohólicas a través de medios digitales.',
      'Servicios': 'Lavanderías, tintorerías y planchadurías, sastrerías, talleres de reparación de ropa y calzado, estudio y laboratorio fotográfico, impresión digital y tatuajes, sala de belleza, peluquerías, estéticas, barbería con venta de productos afines con o sin venta de alimentos y bebidas no alcohólicas, spa, tratamientos estéticos, centros de bronceado, centros de masaje, sanitarios públicos, regaderas, sauna y salas de vapor, servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, mantenimiento y servicios de inmuebles, taller de reparación de electrodomésticos y electrónicos, servicios y/o taller de impresión.',
      'Alimentos Preparados': 'Restaurantes, cafeterías y venta de alimentos con servicio en el auto (sin venta de bebidas alcohólicas), venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental; loncherías, fondas, cafeterías, taquerías o restaurantes con venta de bebidas alcohólicas con o sin música en vivo; vinatería y charcutería con o sin venta de alimentos con o sin degustación; preparación de alimentos para servicios de banquetes.',
      'Alojamiento': 'Albergues, hostales, casas de huéspedes, hoteles, moteles.',
      'Entretenimiento': 'Auditorios, teatros, cines, salas de concierto, cinetecas, autocinemas, centros de entretenimiento tecnológicos, circos, arenas para eventos culturales y/o artísticos, espacios de entretenimiento de videojuegos y/o realidad virtual, centros culturales, casa de cultura, centros de convenciones, teatros al aire libre y ferias; cantinas, bares, cervecerías, pulquerías, mezcalerías, centro botanero sin música en vivo y/o ambiental; cantinas, bares, cervecerías, pulquerías, mezcalerías, karaokes con música en vivo y/o ambiental; centros nocturnos y discotecas; casino, locales de captación de apuestas y juegos de azar; salones de baile; banquetes, eventos, fiestas y fiestas infantiles (con o sin consumo de bebidas alcohólicas); clubes sociales; salones de usos múltiples con o sin venta y/o consumo de bebidas alcohólicas; centros comunitarios.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra; taller de reparación de maquinaria para la construcción; venta de albercas, productos y/o equipos para albercas.',
      'Vehículos': 'Venta, renta y distribución de vehículos, motocicletas y maquinaria ligera; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios para vehículos, motocicletas y bicicletas sin taller de reparación; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios con taller de reparación; venta de refacciones y accesorios para la industria y el comercio; renta y venta de maquinaria y vehículos pesados (grúas, trascabos, plantas de soldar, plantas de luz, bombas industriales y motobombas); taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados (debiendo incluir la zona de taller, reparaciones y maniobras al interior del predio); autolavado, estética automotriz; centros de carga de vehículos eléctricos; estaciones de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Asistencia': 'Instalaciones de asistencia, centros de integración, asociaciones de protección, orfanatos, asilos de ancianos, casa de día para adultos mayores y casa de cuna, estancias para adultos mayores, estancias para personas neurodivergentes y/o diversidad funcional, estancia para personas con problemas visuales, auditivos y enfermedades crónicas.',
      'Asistencia Animal': 'Veterinarias, estéticas caninas (salones de corte), dispensarios veterinarios, farmacias veterinarias, tiendas de animales y accesorios para animales, clínicas veterinarias sin hospitalización ni albergue, hospitales veterinarios, centros antirrábicos y de cuarentena para animales, estancias para animales y albergues para animales, centros de adiestramiento canino sin albergue.',
      'Recreación y Deportes': 'Club campestre y club de golf, parque de diversiones o atracciones, instalaciones para espectáculos deportivos (arenas, estadios, hipódromos, autódromos, galgódromos, plazas de toros, lienzos charros e instalaciones para jaripeos), canchas deportivas, albercas, escuelas de natación, balnearios, centros deportivos, pistas de patinaje, práctica de golf y squash, parques públicos y sus instalaciones deportivas y recreativas, campo de gotcha y campos de tiro, campo de práctica de golf, parque temático, pista de kartismo y go karts, muros de escalada y salón de trampolines, salón de entretenimiento y destreza de actividades físicas, salas de gimnasia, gimnasio, acondicionamiento físico, danza y actividades físicas, salones de yoga, tai chi y meditación; boliche, billar y juegos de mesa sin venta y/o consumo de bebidas alcohólicas; boliche, billar y juegos de mesa con venta y/o consumo de bebidas alcohólicas; juegos electrónicos, máquinas de videojuegos, entretenimiento (juegos de habilidades y/o destreza, no de azar); embarcadero y espacios para actividades acuáticas; plazas públicas y explanadas.',
      'Administración': 'Oficinas de instituciones de asistencia; oficinas y despachos de servicios profesionales, de consultoría, notariales, jurídicos, aduanales, financieros, contables, auditoría; agencias matrimoniales, de viajes, noticias, publicidad, relaciones públicas, cobranzas, colocación y administración de personal; oficinas de gobierno en general, de organismos gremiales y organizaciones civiles, políticas, culturales, deportivas, recreativas y religiosas; oficinas gubernamentales, diplomáticas y consulares; sucursales bancarias, casa de empeño, casa de cambio y casa de bolsa; cajeros automáticos; mini bodega de almacenamiento de artículos no perecederos con oficina.',
      'Almacenamiento y Abasto': 'Bodegas de acopio de productos no perecederos (con o sin oficinas), central o mercado de abastos, mercado o tianguis.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía; agencia de correos, telégrafos y teléfonos; centrales telefónicas y/o de telecomunicación con o sin servicio al público; estación de radio o TV sin auditorio; estación de radio o TV con auditorio; estudios cinematográficos, audiovisuales, musicales, digitales y de grabación.',
      'Transporte': 'Terminales de carga y descarga con o sin oficinas, servicio de báscula, servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos, encierro y mantenimiento de vehículos, pensiones de automóviles (corralón) y patio de maniobras, helipuertos, estaciones de transporte intermodal.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, tribunales y juzgados, central de emergencias y estación de ambulancias.',
      'Infraestructura': 'Generadores de energía eléctrica limpia (eólica, fotovoltaica, hidráulica).',
      'Microindustria': 'Producción artesanal y microindustrial de alimentos (tortillerías, panadería, repostería y pastelería); imprenta; talleres de herrería, maderería, cancelería, vidriería, ebanistería, talabartería, tapicería, tornos (reparación), suajados, carpintería, soldadura y artículos de aluminio; confección de prendas de vestir, calzado y bolsas (sastrería, casas de moda); elaboración de piezas de joyería y orfebrería y labrado.',
      'Industria en General': 'Edición e impresión de periódicos, revistas y libros; corrección de estilo y composición tipográfica; encuadernación; producción de fotograbados, clichés, placas tipográficas, placas de offset y litografía; sellos metálicos y de goma; materiales para fotocomposición a nivel microindustrial o artesanal; fotolito.',
      'Instalaciones Religiosas': 'Templos y lugares para el culto, seminarios y conventos.',
      'Mortuorio': 'Cementerios, crematorios, agencias de inhumación con crematorio, mausoleos y criptas, velatorios y agencias funerarias.',
      'Equipamiento': 'Terminales y estaciones de autobuses foráneos (con servicios anexos), venta de gasolina, diésel, biodiésel y gas L.P., gas natural y mixtos para vehículos con o sin servicios anexos.',
      'Agropecuario': 'Viveros e invernaderos para producción de plantas, vegetales, pastos y árboles frutales; huertas, viñedos con o sin servicio de restaurante y/o área de degustación; huertos, hortalizas, granjas, recolección y venta de productos y actividades turísticas.',
    },
  },
  'CS-Md': {
    'CS — Comercio y Servicios': {
      'Vivienda': 'Habitacional plurifamiliar.',
      'Educación': 'Guarderías, jardines de niños, preescolar, estancia infantil, escuelas primarias, secundarias, técnicas y telesecundarias, preparatorias, vocacionales, bachilleratos técnicos, escuelas de capacitación, educación semi-presencial y academias, politécnicos, sistemas tecnológicos, universidades, escuelas normales, centros de estudios de postgrado y semi presencial, centros y laboratorios de investigación, oficinas con servicios de educación virtual o a distancia, jardines botánicos, observatorios, zoológicos y acuarios, galerías de arte, centros de exposiciones temporales, museos y planetarios, centros procesadores de información y centros de información, bibliotecas, hemerotecas y ludotecas.',
      'Salud': 'Consultorios para odontólogos, oftalmólogos, quiroprácticos, nutriólogos, psicólogos y médicos en general; consultorios de atención de adicciones, planificación familiar, terapia ocupacional y del habla y laboratorios de análisis clínicos; medicina alternativa, centros de rehabilitación de alcohólicos y adicciones, clínicas para el tratamiento en adicciones y/o trastornos de salud mental, centro de acuaterapia, centros de salud, clínicas de emergencia y clínicas generales, clínicas ambulatorias, clínicas de cuidado corporal, centros de tomas de muestra para análisis clínicos con o sin laboratorio y centro médico, hospital general, de urgencias, de especialidades, hospital psiquiátrico, centros de hemodiálisis, tratamiento de quimioterapia y radioterapia, centro de tratamiento de enfermedades crónicas.',
      'Comercio': 'Venta o renta de ropa y calzado, mercerías y boneterías, artículos domésticos y de limpieza, libros o revistas, artículos fotográficos y de copiado, productos homeopáticos, artesanías, cuadros y marcos, artículos religiosos, venta de muebles, mueblerías, venta de artículos musicales e instrumentos musicales, artículos para fiestas, papelerías y fotocopias, juguetería, útiles escolares, de oficina y de dibujo, venta de artículos impresos, lotería y pronósticos deportivos, deportes, equipos para excursionismo, artículos de plástico y desechables, joyerías y relojerías, paneles solares y sus complementos, venta de productos de limpieza por medios automatizados, pinturas y tlapalería, tapicerías, cortinas, malla sombras, regalos, florería, ferreterías, venta de carbón, farmacias, boticas, medicina alternativa y/o tradicional, perfumerías y cosméticos, instrumental médico, concentradores de oxígeno, venta de tanques de oxígeno medicinal e industria, frutas y legumbres, venta de pan y pasteles, misceláneas sin venta de bebidas alcohólicas, carnicerías, pollerías y pescaderías, rosticerías y venta de tamales, lecherías, cremerías, embutidos y salchichonerías, huevo al menudeo, paleterías, neverías y dulcerías, cocina económica (solo para llevar), venta de agua a granel purificada por medios automatizados, venta de granos, semillas, forrajes, chiles y molinos de nixtamal, depósito de venta de bebidas no alcohólicas, viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles, tienda abarrotes, misceláneas, vinaterías, depósitos de cerveza, tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), tiendas de artículos sexuales para adultos, compraventa de material de desperdicios no industriales susceptibles de reciclaje (únicamente separación), instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial; tiendas de autoservicio, plazas comerciales, centros comerciales y tiendas departamentales con o sin venta de bebidas alcohólicas; supermercados de venta y distribución con o sin venta de bebidas alcohólicas a través de medios digitales.',
      'Servicios': 'Lavanderías, tintorerías y planchadurías, sastrerías, talleres de reparación de ropa y calzado, estudio y laboratorio fotográfico, impresión digital y tatuajes, sala de belleza, peluquerías, estéticas, barbería con venta de productos afines con o sin venta de alimentos y bebidas no alcohólicas, spa, tratamientos estéticos, centros de bronceado, centros de masaje, sanitarios públicos, regaderas, sauna y salas de vapor, servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, mantenimiento y servicios de inmuebles, taller de reparación de electrodomésticos y electrónicos, servicios y/o taller de impresión.',
      'Alimentos Preparados': 'Restaurantes, cafeterías y venta de alimentos con servicio en el auto (sin venta de bebidas alcohólicas), venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental; loncherías, fondas, cafeterías, taquerías o restaurantes con venta de bebidas alcohólicas con o sin música en vivo; vinatería y charcutería con o sin venta de alimentos con o sin degustación; preparación de alimentos para servicios de banquetes.',
      'Alojamiento': 'Albergues, hostales, casas de huéspedes, hoteles, moteles.',
      'Entretenimiento': 'Auditorios, teatros, cines, salas de concierto, cinetecas, autocinemas, centros de entretenimiento tecnológicos, circos, arenas para eventos culturales y/o artísticos, espacios de entretenimiento de videojuegos y/o realidad virtual, centros culturales, casa de cultura, centros de convenciones, teatros al aire libre y ferias; cantinas, bares, cervecerías, pulquerías, mezcalerías, centro botanero sin música en vivo y/o ambiental; cantinas, bares, cervecerías, pulquerías, mezcalerías, karaokes con música en vivo y/o ambiental; centros nocturnos y discotecas; casino, locales de captación de apuestas y juegos de azar; salones de baile; banquetes, eventos, fiestas y fiestas infantiles (con o sin consumo de bebidas alcohólicas); clubes sociales; salones de usos múltiples con o sin venta y/o consumo de bebidas alcohólicas; centros comunitarios.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra; taller de reparación de maquinaria para la construcción; venta de albercas, productos y/o equipos para albercas.',
      'Vehículos': 'Venta, renta y distribución de vehículos, motocicletas y maquinaria ligera; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios para vehículos, motocicletas y bicicletas sin taller de reparación; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios con taller de reparación; venta de refacciones y accesorios para la industria y el comercio; renta y venta de maquinaria y vehículos pesados (grúas, trascabos, plantas de soldar, plantas de luz, bombas industriales y motobombas); taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados (debiendo incluir la zona de taller, reparaciones y maniobras al interior del predio); autolavado, estética automotriz; centros de carga de vehículos eléctricos; estaciones de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Asistencia': 'Instalaciones de asistencia, centros de integración, asociaciones de protección, orfanatos, asilos de ancianos, casa de día para adultos mayores y casa de cuna, estancias para adultos mayores, estancias para personas neurodivergentes y/o diversidad funcional, estancia para personas con problemas visuales, auditivos y enfermedades crónicas.',
      'Asistencia Animal': 'Veterinarias, estéticas caninas (salones de corte), dispensarios veterinarios, farmacias veterinarias, tiendas de animales y accesorios para animales, clínicas veterinarias sin hospitalización ni albergue, hospitales veterinarios, centros antirrábicos y de cuarentena para animales, estancias para animales y albergues para animales, centros de adiestramiento canino sin albergue.',
      'Recreación y Deportes': 'Club campestre y club de golf, parque de diversiones o atracciones, instalaciones para espectáculos deportivos (arenas, estadios, hipódromos, autódromos, galgódromos, plazas de toros, lienzos charros e instalaciones para jaripeos), canchas deportivas, albercas, escuelas de natación, balnearios, centros deportivos, pistas de patinaje, práctica de golf y squash, parques públicos y sus instalaciones deportivas y recreativas, campo de gotcha y campos de tiro, campo de práctica de golf, parque temático, pista de kartismo y go karts, muros de escalada y salón de trampolines, salón de entretenimiento y destreza de actividades físicas, salas de gimnasia, gimnasio, acondicionamiento físico, danza y actividades físicas, salones de yoga, tai chi y meditación; boliche, billar y juegos de mesa sin venta y/o consumo de bebidas alcohólicas; boliche, billar y juegos de mesa con venta y/o consumo de bebidas alcohólicas; juegos electrónicos, máquinas de videojuegos, entretenimiento (juegos de habilidades y/o destreza, no de azar); embarcadero y espacios para actividades acuáticas; plazas públicas y explanadas.',
      'Administración': 'Oficinas de instituciones de asistencia; oficinas y despachos de servicios profesionales, de consultoría, notariales, jurídicos, aduanales, financieros, contables, auditoría; agencias matrimoniales, de viajes, noticias, publicidad, relaciones públicas, cobranzas, colocación y administración de personal; oficinas de gobierno en general, de organismos gremiales y organizaciones civiles, políticas, culturales, deportivas, recreativas y religiosas; oficinas gubernamentales, diplomáticas y consulares; sucursales bancarias, casa de empeño, casa de cambio y casa de bolsa; cajeros automáticos; mini bodega de almacenamiento de artículos no perecederos con oficina.',
      'Almacenamiento y Abasto': 'Bodegas de acopio de productos no perecederos (con o sin oficinas), central o mercado de abastos, mercado o tianguis.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía; agencia de correos, telégrafos y teléfonos; centrales telefónicas y/o de telecomunicación con o sin servicio al público; estación de radio o TV sin auditorio; estación de radio o TV con auditorio; estudios cinematográficos, audiovisuales, musicales, digitales y de grabación.',
      'Transporte': 'Terminales de carga y descarga con o sin oficinas, servicio de báscula, servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos, encierro y mantenimiento de vehículos, pensiones de automóviles (corralón) y patio de maniobras, helipuertos, estaciones de transporte intermodal.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, tribunales y juzgados, central de emergencias y estación de ambulancias.',
      'Infraestructura': 'Generadores de energía eléctrica limpia (eólica, fotovoltaica, hidráulica).',
      'Microindustria': 'Producción artesanal y microindustrial de alimentos (tortillerías, panadería, repostería y pastelería); imprenta; talleres de herrería, maderería, cancelería, vidriería, ebanistería, talabartería, tapicería, tornos (reparación), suajados, carpintería, soldadura y artículos de aluminio; confección de prendas de vestir, calzado y bolsas (sastrería, casas de moda); elaboración de piezas de joyería y orfebrería y labrado.',
      'Industria en General': 'Edición e impresión de periódicos, revistas y libros; corrección de estilo y composición tipográfica; encuadernación; producción de fotograbados, clichés, placas tipográficas, placas de offset y litografía; sellos metálicos y de goma; materiales para fotocomposición a nivel microindustrial o artesanal; fotolito.',
      'Instalaciones Religiosas': 'Templos y lugares para el culto, seminarios y conventos.',
      'Mortuorio': 'Cementerios, crematorios, agencias de inhumación con crematorio, mausoleos y criptas, velatorios y agencias funerarias.',
      'Equipamiento': 'Terminales y estaciones de autobuses foráneos (con servicios anexos), venta de gasolina, diésel, biodiésel y gas L.P., gas natural y mixtos para vehículos con o sin servicios anexos.',
      'Agropecuario': 'Viveros e invernaderos para producción de plantas, vegetales, pastos y árboles frutales; huertas, viñedos con o sin servicio de restaurante y/o área de degustación; huertos, hortalizas, granjas, recolección y venta de productos y actividades turísticas.',
    },
  },
  'HC-At': {
    'HC — Habitacional con Comercio': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Educación': 'Guarderías, jardines de niños, preescolar, estancia infantil, escuelas primarias, secundarias, técnicas y telesecundarias, preparatorias, vocacionales, bachilleratos técnicos, escuelas de capacitación, educación semi-presencial y academias, politécnicos, sistemas tecnológicos, universidades, escuelas normales, centros de estudios de postgrado y semi presencial, centros y laboratorios de investigación, oficinas con servicios de educación virtual o a distancia, galerías de arte, centros de exposiciones temporales, museos y planetarios, centros procesadores de información y centros de información, bibliotecas, hemerotecas y ludotecas.',
      'Salud': 'Consultorios para odontólogos, oftalmólogos, quiroprácticos, nutriólogos, psicólogos y médicos en general; consultorios de atención de adicciones, planificación familiar, terapia ocupacional y del habla y laboratorios de análisis clínicos; medicina alternativa, centros de rehabilitación de alcohólicos y adicciones, clínicas para el tratamiento en adicciones y/o trastornos de salud mental, centro de acuaterapia, centros de salud, clínicas de emergencia y clínicas generales, clínicas ambulatorias, clínicas de cuidado corporal, centros de tomas de muestra para análisis clínicos con o sin laboratorio y centro médico, hospital general, de urgencias, de especialidades, hospital psiquiátrico, centros de hemodiálisis, tratamiento de quimioterapia y radioterapia, centro de tratamiento de enfermedades crónicas.',
      'Comercio': 'Venta o renta de ropa y calzado, mercerías y boneterías, artículos domésticos y de limpieza, libros o revistas, artículos fotográficos y de copiado, productos homeopáticos, artesanías, cuadros y marcos, artículos religiosos, venta de muebles, mueblerías, venta de artículos musicales e instrumentos musicales, artículos para fiestas, papelerías y fotocopias, juguetería, útiles escolares, de oficina y de dibujo, venta de artículos impresos, lotería y pronósticos deportivos, deportes, equipos para excursionismo, artículos de plástico y desechables, joyerías y relojerías, paneles solares y sus complementos, venta de productos de limpieza por medios automatizados, pinturas y tlapalería, tapicerías, cortinas, malla sombras, regalos, florería, ferreterías, venta de carbón, farmacias, boticas, medicina alternativa y/o tradicional, perfumerías y cosméticos, instrumental médico, concentradores de oxígeno, venta de tanques de oxígeno medicinal e industria, frutas y legumbres, venta de pan y pasteles, misceláneas sin venta de bebidas alcohólicas, carnicerías, pollerías y pescaderías, rosticerías y venta de tamales, lecherías, cremerías, embutidos y salchichonerías, huevo al menudeo, paleterías, neverías y dulcerías, cocina económica (solo para llevar), venta de agua a granel purificada por medios automatizados, venta de granos, semillas, forrajes, chiles y molinos de nixtamal, depósito de venta de bebidas no alcohólicas, viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles, tienda abarrotes, misceláneas, vinaterías, depósitos de cerveza, tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), tiendas de artículos sexuales para adultos, compraventa de material de desperdicios no industriales susceptibles de reciclaje (únicamente separación), instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial; tiendas de autoservicio, plazas comerciales, centros comerciales y tiendas departamentales con o sin venta de bebidas alcohólicas.',
      'Servicios': 'Lavanderías, tintorerías y planchadurías, sastrerías, talleres de reparación de ropa y calzado, estudio y laboratorio fotográfico, impresión digital y tatuajes, sala de belleza, peluquerías, estéticas, barbería con venta de productos afines con o sin venta de alimentos y bebidas no alcohólicas, spa, tratamientos estéticos, centros de bronceado, centros de masaje, sanitarios públicos, regaderas, sauna y salas de vapor, servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, mantenimiento y servicios de inmuebles, taller de reparación de electrodomésticos y electrónicos, servicios y/o taller de impresión.',
      'Alimentos Preparados': 'Restaurantes, cafeterías y venta de alimentos con servicio en el auto (sin venta de bebidas alcohólicas), venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental; loncherías, fondas, cafeterías, taquerías o restaurantes con venta de bebidas alcohólicas con o sin música en vivo; vinatería y charcutería con o sin venta de alimentos con o sin degustación; preparación de alimentos para servicios de banquetes.',
      'Alojamiento': 'Albergues, hostales, casas de huéspedes, hoteles, moteles.',
      'Entretenimiento': 'Auditorios, teatros, cines, salas de concierto, cinetecas, autocinemas, centros de entretenimiento tecnológicos, circos, arenas para eventos culturales y/o artísticos, espacios de entretenimiento de videojuegos y/o realidad virtual, centros culturales, casa de cultura, centros de convenciones, teatros al aire libre y ferias; cantinas, bares, cervecerías, pulquerías, mezcalerías, centro botanero sin música en vivo y/o ambiental; cantinas, bares, cervecerías, pulquerías, mezcalerías, karaokes con música en vivo y/o ambiental; centros nocturnos y discotecas; salones de baile; banquetes, eventos, fiestas y fiestas infantiles (con o sin consumo de bebidas alcohólicas); clubes sociales; salones de usos múltiples con o sin venta y/o consumo de bebidas alcohólicas; centros comunitarios.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra; taller de reparación de maquinaria para la construcción; venta de albercas, productos y/o equipos para albercas.',
      'Vehículos': 'Venta, renta y distribución de vehículos, motocicletas y maquinaria ligera; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios sin taller de reparación; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios con taller de reparación; venta de refacciones y accesorios para la industria y el comercio; renta y venta de maquinaria y vehículos pesados (grúas, trascabos, plantas de soldar, plantas de luz, bombas industriales y motobombas); taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados (debiendo incluir la zona de taller, reparaciones y maniobras al interior del predio); autolavado, estética automotriz; centros de carga de vehículos eléctricos; estaciones de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Asistencia': 'Instalaciones de asistencia, centros de integración, asociaciones de protección, orfanatos, asilos de ancianos, casa de día para adultos mayores y casa de cuna, estancias para adultos mayores, estancias para personas neurodivergentes y/o diversidad funcional, estancia para personas con problemas visuales, auditivos y enfermedades crónicas.',
      'Asistencia Animal': 'Veterinarias, estéticas caninas (salones de corte), dispensarios veterinarios, farmacias veterinarias, tiendas de animales y accesorios para animales, clínicas veterinarias sin hospitalización ni albergue, hospitales veterinarios, centros de adiestramiento canino sin albergue.',
      'Recreación y Deportes': 'Club campestre y club de golf, instalaciones para espectáculos deportivos (arenas, estadios, hipódromos, autódromos, galgódromos, plazas de toros, lienzos charros e instalaciones para jaripeos), canchas deportivas, albercas, escuelas de natación, balnearios, centros deportivos, pistas de patinaje, práctica de golf y squash, parques públicos y sus instalaciones deportivas y recreativas, campo de gotcha y campos de tiro, campo de práctica de golf, parque temático, pista de kartismo y go karts, muros de escalada y salón de trampolines, salón de entretenimiento y destreza de actividades físicas, salas de gimnasia, gimnasio, acondicionamiento físico, danza y actividades físicas, salones de yoga, tai chi y meditación; boliche, billar y juegos de mesa sin venta y/o consumo de bebidas alcohólicas; boliche, billar y juegos de mesa con venta y/o consumo de bebidas alcohólicas; juegos electrónicos, máquinas de videojuegos, entretenimiento (juegos de habilidades y/o destreza, no de azar); plazas públicas y explanadas.',
      'Administración': 'Oficinas de instituciones de asistencia; oficinas y despachos de servicios profesionales, de consultoría, notariales, jurídicos, aduanales, financieros, contables, auditoría; agencias matrimoniales, de viajes, noticias, publicidad, relaciones públicas, cobranzas, colocación y administración de personal; oficinas de gobierno en general, de organismos gremiales y organizaciones civiles, políticas, culturales, deportivas, recreativas y religiosas; oficinas gubernamentales, diplomáticas y consulares; sucursales bancarias, casa de empeño, casa de cambio y casa de bolsa; cajeros automáticos; mini bodega de almacenamiento de artículos no perecederos con oficina.',
      'Almacenamiento y Abasto': 'Bodegas de acopio de productos no perecederos (con o sin oficinas), mercado o tianguis.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía; agencia de correos, telégrafos y teléfonos; centrales telefónicas y/o de telecomunicación con o sin servicio al público; estación de radio o TV sin auditorio; estación de radio o TV con auditorio; estudios cinematográficos, audiovisuales, musicales, digitales y de grabación.',
      'Transporte': 'Servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos, encierro y mantenimiento de vehículos, pensiones de automóviles (corralón) y patio de maniobras, helipuertos, estaciones de transporte intermodal.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, tribunales y juzgados, central de emergencias y estación de ambulancias.',
      'Microindustria': 'Producción artesanal y microindustrial de alimentos (tortillerías, panadería, repostería y pastelería); imprenta; talleres de herrería, maderería, cancelería, vidriería, ebanistería, talabartería, tapicería, tornos (reparación), suajados, carpintería, soldadura y artículos de aluminio; confección de prendas de vestir, calzado y bolsas (sastrería, casas de moda); elaboración de piezas de joyería y orfebrería y labrado.',
      'Industria en General': 'Edición e impresión de periódicos, revistas y libros; corrección de estilo y composición tipográfica; encuadernación; producción de fotograbados, clichés, placas tipográficas, placas de offset y litografía; sellos metálicos y de goma; materiales para fotocomposición a nivel microindustrial o artesanal; fotolito.',
      'Instalaciones Religiosas': 'Templos y lugares para el culto, seminarios y conventos.',
      'Mortuorio': 'Velatorios y agencias funerarias.',
      'Agropecuario': 'Viveros e invernaderos para producción de plantas, vegetales, pastos y árboles frutales; huertas.',
    },
  },
  'HC-MdI': {
    'HC — Habitacional con Comercio': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Educación': 'Guarderías, jardines de niños, preescolar, estancia infantil, escuelas primarias, secundarias, técnicas y telesecundarias, preparatorias, vocacionales, bachilleratos técnicos, escuelas de capacitación, educación semi-presencial y academias, politécnicos, sistemas tecnológicos, universidades, escuelas normales, centros de estudios de postgrado y semi presencial, centros y laboratorios de investigación, oficinas con servicios de educación virtual o a distancia, galerías de arte, centros de exposiciones temporales, museos y planetarios, centros procesadores de información y centros de información, bibliotecas, hemerotecas y ludotecas.',
      'Salud': 'Consultorios para odontólogos, oftalmólogos, quiroprácticos, nutriólogos, psicólogos y médicos en general; consultorios de atención de adicciones, planificación familiar, terapia ocupacional y del habla y laboratorios de análisis clínicos; medicina alternativa, centros de rehabilitación de alcohólicos y adicciones, clínicas para el tratamiento en adicciones y/o trastornos de salud mental, centro de acuaterapia, centros de salud, clínicas de emergencia y clínicas generales, clínicas ambulatorias, clínicas de cuidado corporal, centros de tomas de muestra para análisis clínicos con o sin laboratorio y centro médico, hospital general, de urgencias, de especialidades, hospital psiquiátrico, centros de hemodiálisis, tratamiento de quimioterapia y radioterapia, centro de tratamiento de enfermedades crónicas.',
      'Comercio': 'Venta o renta de ropa y calzado, mercerías y boneterías, artículos domésticos y de limpieza, libros o revistas, artículos fotográficos y de copiado, productos homeopáticos, artesanías, cuadros y marcos, artículos religiosos, venta de muebles, mueblerías, venta de artículos musicales e instrumentos musicales, artículos para fiestas, papelerías y fotocopias, juguetería, útiles escolares, de oficina y de dibujo, venta de artículos impresos, lotería y pronósticos deportivos, deportes, equipos para excursionismo, artículos de plástico y desechables, joyerías y relojerías, paneles solares y sus complementos, venta de productos de limpieza por medios automatizados, pinturas y tlapalería, tapicerías, cortinas, malla sombras, regalos, florería, ferreterías, venta de carbón, farmacias, boticas, medicina alternativa y/o tradicional, perfumerías y cosméticos, instrumental médico, concentradores de oxígeno, venta de tanques de oxígeno medicinal e industria, frutas y legumbres, venta de pan y pasteles, misceláneas sin venta de bebidas alcohólicas, carnicerías, pollerías y pescaderías, rosticerías y venta de tamales, lecherías, cremerías, embutidos y salchichonerías, huevo al menudeo, paleterías, neverías y dulcerías, cocina económica (solo para llevar), venta de agua a granel purificada por medios automatizados, venta de granos, semillas, forrajes, chiles y molinos de nixtamal, depósito de venta de bebidas no alcohólicas, viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles, tienda abarrotes, misceláneas, vinaterías, depósitos de cerveza, tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), tiendas de artículos sexuales para adultos, compraventa de material de desperdicios no industriales susceptibles de reciclaje (únicamente separación), instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial; tiendas de autoservicio, plazas comerciales, centros comerciales y tiendas departamentales con o sin venta de bebidas alcohólicas.',
      'Servicios': 'Lavanderías, tintorerías y planchadurías, sastrerías, talleres de reparación de ropa y calzado, estudio y laboratorio fotográfico, impresión digital y tatuajes, sala de belleza, peluquerías, estéticas, barbería con venta de productos afines con o sin venta de alimentos y bebidas no alcohólicas, spa, tratamientos estéticos, centros de bronceado, centros de masaje, sanitarios públicos, regaderas, sauna y salas de vapor, servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, mantenimiento y servicios de inmuebles, taller de reparación de electrodomésticos y electrónicos, servicios y/o taller de impresión.',
      'Alimentos Preparados': 'Restaurantes, cafeterías y venta de alimentos con servicio en el auto (sin venta de bebidas alcohólicas), venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental; loncherías, fondas, cafeterías, taquerías o restaurantes con venta de bebidas alcohólicas con o sin música en vivo; vinatería y charcutería con o sin venta de alimentos con o sin degustación; preparación de alimentos para servicios de banquetes.',
      'Alojamiento': 'Albergues, hostales, casas de huéspedes, hoteles, moteles.',
      'Entretenimiento': 'Auditorios, teatros, cines, salas de concierto, cinetecas, autocinemas, centros de entretenimiento tecnológicos, circos, arenas para eventos culturales y/o artísticos, espacios de entretenimiento de videojuegos y/o realidad virtual, centros culturales, casa de cultura, centros de convenciones, teatros al aire libre y ferias; cantinas, bares, cervecerías, pulquerías, mezcalerías, centro botanero sin música en vivo y/o ambiental; cantinas, bares, cervecerías, pulquerías, mezcalerías, karaokes con música en vivo y/o ambiental; centros nocturnos y discotecas; salones de baile; banquetes, eventos, fiestas y fiestas infantiles (con o sin consumo de bebidas alcohólicas); clubes sociales; salones de usos múltiples con o sin venta y/o consumo de bebidas alcohólicas; centros comunitarios.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra; taller de reparación de maquinaria para la construcción; venta de albercas, productos y/o equipos para albercas.',
      'Vehículos': 'Venta, renta y distribución de vehículos, motocicletas y maquinaria ligera; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios sin taller de reparación; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios con taller de reparación; venta de refacciones y accesorios para la industria y el comercio; renta y venta de maquinaria y vehículos pesados (grúas, trascabos, plantas de soldar, plantas de luz, bombas industriales y motobombas); taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados (debiendo incluir la zona de taller, reparaciones y maniobras al interior del predio); autolavado, estética automotriz; centros de carga de vehículos eléctricos; estaciones de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Asistencia': 'Instalaciones de asistencia, centros de integración, asociaciones de protección, orfanatos, asilos de ancianos, casa de día para adultos mayores y casa de cuna, estancias para adultos mayores, estancias para personas neurodivergentes y/o diversidad funcional, estancia para personas con problemas visuales, auditivos y enfermedades crónicas.',
      'Asistencia Animal': 'Veterinarias, estéticas caninas (salones de corte), dispensarios veterinarios, farmacias veterinarias, tiendas de animales y accesorios para animales, clínicas veterinarias sin hospitalización ni albergue, hospitales veterinarios, centros de adiestramiento canino sin albergue.',
      'Recreación y Deportes': 'Club campestre y club de golf, instalaciones para espectáculos deportivos (arenas, estadios, hipódromos, autódromos, galgódromos, plazas de toros, lienzos charros e instalaciones para jaripeos), canchas deportivas, albercas, escuelas de natación, balnearios, centros deportivos, pistas de patinaje, práctica de golf y squash, parques públicos y sus instalaciones deportivas y recreativas, campo de gotcha y campos de tiro, campo de práctica de golf, parque temático, pista de kartismo y go karts, muros de escalada y salón de trampolines, salón de entretenimiento y destreza de actividades físicas, salas de gimnasia, gimnasio, acondicionamiento físico, danza y actividades físicas, salones de yoga, tai chi y meditación; boliche, billar y juegos de mesa sin venta y/o consumo de bebidas alcohólicas; boliche, billar y juegos de mesa con venta y/o consumo de bebidas alcohólicas; juegos electrónicos, máquinas de videojuegos, entretenimiento (juegos de habilidades y/o destreza, no de azar); plazas públicas y explanadas.',
      'Administración': 'Oficinas de instituciones de asistencia; oficinas y despachos de servicios profesionales, de consultoría, notariales, jurídicos, aduanales, financieros, contables, auditoría; agencias matrimoniales, de viajes, noticias, publicidad, relaciones públicas, cobranzas, colocación y administración de personal; oficinas de gobierno en general, de organismos gremiales y organizaciones civiles, políticas, culturales, deportivas, recreativas y religiosas; oficinas gubernamentales, diplomáticas y consulares; sucursales bancarias, casa de empeño, casa de cambio y casa de bolsa; cajeros automáticos; mini bodega de almacenamiento de artículos no perecederos con oficina.',
      'Almacenamiento y Abasto': 'Bodegas de acopio de productos no perecederos (con o sin oficinas), mercado o tianguis.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía; agencia de correos, telégrafos y teléfonos; centrales telefónicas y/o de telecomunicación con o sin servicio al público; estación de radio o TV sin auditorio; estación de radio o TV con auditorio; estudios cinematográficos, audiovisuales, musicales, digitales y de grabación.',
      'Transporte': 'Servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos, encierro y mantenimiento de vehículos, pensiones de automóviles (corralón) y patio de maniobras, helipuertos, estaciones de transporte intermodal.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, tribunales y juzgados, central de emergencias y estación de ambulancias.',
      'Microindustria': 'Producción artesanal y microindustrial de alimentos (tortillerías, panadería, repostería y pastelería); imprenta; talleres de herrería, maderería, cancelería, vidriería, ebanistería, talabartería, tapicería, tornos (reparación), suajados, carpintería, soldadura y artículos de aluminio; confección de prendas de vestir, calzado y bolsas (sastrería, casas de moda); elaboración de piezas de joyería y orfebrería y labrado.',
      'Industria en General': 'Edición e impresión de periódicos, revistas y libros; corrección de estilo y composición tipográfica; encuadernación; producción de fotograbados, clichés, placas tipográficas, placas de offset y litografía; sellos metálicos y de goma; materiales para fotocomposición a nivel microindustrial o artesanal; fotolito.',
      'Instalaciones Religiosas': 'Templos y lugares para el culto, seminarios y conventos.',
      'Mortuorio': 'Velatorios y agencias funerarias.',
      'Agropecuario': 'Viveros e invernaderos para producción de plantas, vegetales, pastos y árboles frutales; huertas.',
    },
  },
  'HC-Md': {
    'HC — Habitacional con Comercio': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Educación': 'Guarderías, jardines de niños, preescolar, estancia infantil, escuelas primarias, secundarias, técnicas y telesecundarias, preparatorias, vocacionales, bachilleratos técnicos, escuelas de capacitación, educación semi-presencial y academias, politécnicos, sistemas tecnológicos, universidades, escuelas normales, centros de estudios de postgrado y semi presencial, centros y laboratorios de investigación, oficinas con servicios de educación virtual o a distancia, galerías de arte, centros de exposiciones temporales, museos y planetarios, centros procesadores de información y centros de información, bibliotecas, hemerotecas y ludotecas.',
      'Salud': 'Consultorios para odontólogos, oftalmólogos, quiroprácticos, nutriólogos, psicólogos y médicos en general; consultorios de atención de adicciones, planificación familiar, terapia ocupacional y del habla y laboratorios de análisis clínicos; medicina alternativa, centros de rehabilitación de alcohólicos y adicciones, clínicas para el tratamiento en adicciones y/o trastornos de salud mental, centro de acuaterapia, centros de salud, clínicas de emergencia y clínicas generales, clínicas ambulatorias, clínicas de cuidado corporal, centros de tomas de muestra para análisis clínicos con o sin laboratorio y centro médico, hospital general, de urgencias, de especialidades, hospital psiquiátrico, centros de hemodiálisis, tratamiento de quimioterapia y radioterapia, centro de tratamiento de enfermedades crónicas.',
      'Comercio': 'Venta o renta de ropa y calzado, mercerías y boneterías, artículos domésticos y de limpieza, libros o revistas, artículos fotográficos y de copiado, productos homeopáticos, artesanías, cuadros y marcos, artículos religiosos, venta de muebles, mueblerías, venta de artículos musicales e instrumentos musicales, artículos para fiestas, papelerías y fotocopias, juguetería, útiles escolares, de oficina y de dibujo, venta de artículos impresos, lotería y pronósticos deportivos, deportes, equipos para excursionismo, artículos de plástico y desechables, joyerías y relojerías, paneles solares y sus complementos, venta de productos de limpieza por medios automatizados, pinturas y tlapalería, tapicerías, cortinas, malla sombras, regalos, florería, ferreterías, venta de carbón, farmacias, boticas, medicina alternativa y/o tradicional, perfumerías y cosméticos, instrumental médico, concentradores de oxígeno, venta de tanques de oxígeno medicinal e industria, frutas y legumbres, venta de pan y pasteles, misceláneas sin venta de bebidas alcohólicas, carnicerías, pollerías y pescaderías, rosticerías y venta de tamales, lecherías, cremerías, embutidos y salchichonerías, huevo al menudeo, paleterías, neverías y dulcerías, cocina económica (solo para llevar), venta de agua a granel purificada por medios automatizados, venta de granos, semillas, forrajes, chiles y molinos de nixtamal, depósito de venta de bebidas no alcohólicas, viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles, tienda abarrotes, misceláneas, vinaterías, depósitos de cerveza, tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), tiendas de artículos sexuales para adultos, compraventa de material de desperdicios no industriales susceptibles de reciclaje (únicamente separación), instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial; tiendas de autoservicio, plazas comerciales, centros comerciales y tiendas departamentales con o sin venta de bebidas alcohólicas.',
      'Servicios': 'Lavanderías, tintorerías y planchadurías, sastrerías, talleres de reparación de ropa y calzado, estudio y laboratorio fotográfico, impresión digital y tatuajes, sala de belleza, peluquerías, estéticas, barbería con venta de productos afines con o sin venta de alimentos y bebidas no alcohólicas, spa, tratamientos estéticos, centros de bronceado, centros de masaje, sanitarios públicos, regaderas, sauna y salas de vapor, servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, mantenimiento y servicios de inmuebles, taller de reparación de electrodomésticos y electrónicos, servicios y/o taller de impresión.',
      'Alimentos Preparados': 'Restaurantes, cafeterías y venta de alimentos con servicio en el auto (sin venta de bebidas alcohólicas), venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental; loncherías, fondas, cafeterías, taquerías o restaurantes con venta de bebidas alcohólicas con o sin música en vivo; vinatería y charcutería con o sin venta de alimentos con o sin degustación; preparación de alimentos para servicios de banquetes.',
      'Alojamiento': 'Albergues, hostales, casas de huéspedes, hoteles, moteles.',
      'Entretenimiento': 'Auditorios, teatros, cines, salas de concierto, cinetecas, autocinemas, centros de entretenimiento tecnológicos, circos, arenas para eventos culturales y/o artísticos, espacios de entretenimiento de videojuegos y/o realidad virtual, centros culturales, casa de cultura, centros de convenciones, teatros al aire libre y ferias; cantinas, bares, cervecerías, pulquerías, mezcalerías, centro botanero sin música en vivo y/o ambiental; cantinas, bares, cervecerías, pulquerías, mezcalerías, karaokes con música en vivo y/o ambiental; centros nocturnos y discotecas; salones de baile; banquetes, eventos, fiestas y fiestas infantiles (con o sin consumo de bebidas alcohólicas); clubes sociales; salones de usos múltiples con o sin venta y/o consumo de bebidas alcohólicas; centros comunitarios.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra; taller de reparación de maquinaria para la construcción; venta de albercas, productos y/o equipos para albercas.',
      'Vehículos': 'Venta, renta y distribución de vehículos, motocicletas y maquinaria ligera; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios sin taller de reparación; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios con taller de reparación; venta de refacciones y accesorios para la industria y el comercio; renta y venta de maquinaria y vehículos pesados (grúas, trascabos, plantas de soldar, plantas de luz, bombas industriales y motobombas); taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados (debiendo incluir la zona de taller, reparaciones y maniobras al interior del predio); autolavado, estética automotriz; centros de carga de vehículos eléctricos; estaciones de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Asistencia': 'Instalaciones de asistencia, centros de integración, asociaciones de protección, orfanatos, asilos de ancianos, casa de día para adultos mayores y casa de cuna, estancias para adultos mayores, estancias para personas neurodivergentes y/o diversidad funcional, estancia para personas con problemas visuales, auditivos y enfermedades crónicas.',
      'Asistencia Animal': 'Veterinarias, estéticas caninas (salones de corte), dispensarios veterinarios, farmacias veterinarias, tiendas de animales y accesorios para animales, clínicas veterinarias sin hospitalización ni albergue, hospitales veterinarios, centros de adiestramiento canino sin albergue.',
      'Recreación y Deportes': 'Club campestre y club de golf, instalaciones para espectáculos deportivos (arenas, estadios, hipódromos, autódromos, galgódromos, plazas de toros, lienzos charros e instalaciones para jaripeos), canchas deportivas, albercas, escuelas de natación, balnearios, centros deportivos, pistas de patinaje, práctica de golf y squash, parques públicos y sus instalaciones deportivas y recreativas, campo de gotcha y campos de tiro, campo de práctica de golf, parque temático, pista de kartismo y go karts, muros de escalada y salón de trampolines, salón de entretenimiento y destreza de actividades físicas, salas de gimnasia, gimnasio, acondicionamiento físico, danza y actividades físicas, salones de yoga, tai chi y meditación; boliche, billar y juegos de mesa sin venta y/o consumo de bebidas alcohólicas; boliche, billar y juegos de mesa con venta y/o consumo de bebidas alcohólicas; juegos electrónicos, máquinas de videojuegos, entretenimiento (juegos de habilidades y/o destreza, no de azar); plazas públicas y explanadas.',
      'Administración': 'Oficinas de instituciones de asistencia; oficinas y despachos de servicios profesionales, de consultoría, notariales, jurídicos, aduanales, financieros, contables, auditoría; agencias matrimoniales, de viajes, noticias, publicidad, relaciones públicas, cobranzas, colocación y administración de personal; oficinas de gobierno en general, de organismos gremiales y organizaciones civiles, políticas, culturales, deportivas, recreativas y religiosas; oficinas gubernamentales, diplomáticas y consulares; sucursales bancarias, casa de empeño, casa de cambio y casa de bolsa; cajeros automáticos; mini bodega de almacenamiento de artículos no perecederos con oficina.',
      'Almacenamiento y Abasto': 'Bodegas de acopio de productos no perecederos (con o sin oficinas), mercado o tianguis.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía; agencia de correos, telégrafos y teléfonos; centrales telefónicas y/o de telecomunicación con o sin servicio al público; estación de radio o TV sin auditorio; estación de radio o TV con auditorio; estudios cinematográficos, audiovisuales, musicales, digitales y de grabación.',
      'Transporte': 'Servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos, encierro y mantenimiento de vehículos, pensiones de automóviles (corralón) y patio de maniobras, helipuertos, estaciones de transporte intermodal.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, tribunales y juzgados, central de emergencias y estación de ambulancias.',
      'Microindustria': 'Producción artesanal y microindustrial de alimentos (tortillerías, panadería, repostería y pastelería); imprenta; talleres de herrería, maderería, cancelería, vidriería, ebanistería, talabartería, tapicería, tornos (reparación), suajados, carpintería, soldadura y artículos de aluminio; confección de prendas de vestir, calzado y bolsas (sastrería, casas de moda); elaboración de piezas de joyería y orfebrería y labrado.',
      'Industria en General': 'Edición e impresión de periódicos, revistas y libros; corrección de estilo y composición tipográfica; encuadernación; producción de fotograbados, clichés, placas tipográficas, placas de offset y litografía; sellos metálicos y de goma; materiales para fotocomposición a nivel microindustrial o artesanal; fotolito.',
      'Instalaciones Religiosas': 'Templos y lugares para el culto, seminarios y conventos.',
      'Mortuorio': 'Velatorios y agencias funerarias.',
      'Agropecuario': 'Viveros e invernaderos para producción de plantas, vegetales, pastos y árboles frutales; huertas.',
    },
  },
  'HC-Bj': {
    'HC — Habitacional con Comercio': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Educación': 'Guarderías, jardines de niños, preescolar, estancia infantil, escuelas primarias, secundarias, técnicas y telesecundarias, preparatorias, vocacionales, bachilleratos técnicos, escuelas de capacitación, educación semi-presencial y academias, politécnicos, sistemas tecnológicos, universidades, escuelas normales, centros de estudios de postgrado y semi presencial, centros y laboratorios de investigación, oficinas con servicios de educación virtual o a distancia, galerías de arte, centros de exposiciones temporales, museos y planetarios, centros procesadores de información y centros de información, bibliotecas, hemerotecas y ludotecas.',
      'Salud': 'Consultorios para odontólogos, oftalmólogos, quiroprácticos, nutriólogos, psicólogos y médicos en general; consultorios de atención de adicciones, planificación familiar, terapia ocupacional y del habla y laboratorios de análisis clínicos; medicina alternativa, centros de rehabilitación de alcohólicos y adicciones, clínicas para el tratamiento en adicciones y/o trastornos de salud mental, centro de acuaterapia, centros de salud, clínicas de emergencia y clínicas generales, clínicas ambulatorias, clínicas de cuidado corporal, centros de tomas de muestra para análisis clínicos con o sin laboratorio y centro médico, hospital general, de urgencias, de especialidades, hospital psiquiátrico, centros de hemodiálisis, tratamiento de quimioterapia y radioterapia, centro de tratamiento de enfermedades crónicas.',
      'Comercio': 'Venta o renta de ropa y calzado, mercerías y boneterías, artículos domésticos y de limpieza, libros o revistas, artículos fotográficos y de copiado, productos homeopáticos, artesanías, cuadros y marcos, artículos religiosos, venta de muebles, mueblerías, venta de artículos musicales e instrumentos musicales, artículos para fiestas, papelerías y fotocopias, juguetería, útiles escolares, de oficina y de dibujo, venta de artículos impresos, lotería y pronósticos deportivos, deportes, equipos para excursionismo, artículos de plástico y desechables, joyerías y relojerías, paneles solares y sus complementos, venta de productos de limpieza por medios automatizados, pinturas y tlapalería, tapicerías, cortinas, malla sombras, regalos, florería, ferreterías, venta de carbón, farmacias, boticas, medicina alternativa y/o tradicional, perfumerías y cosméticos, instrumental médico, concentradores de oxígeno, venta de tanques de oxígeno medicinal e industria, frutas y legumbres, venta de pan y pasteles, misceláneas sin venta de bebidas alcohólicas, carnicerías, pollerías y pescaderías, rosticerías y venta de tamales, lecherías, cremerías, embutidos y salchichonerías, huevo al menudeo, paleterías, neverías y dulcerías, cocina económica (solo para llevar), venta de agua a granel purificada por medios automatizados, venta de granos, semillas, forrajes, chiles y molinos de nixtamal, depósito de venta de bebidas no alcohólicas, viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles, tienda abarrotes, misceláneas, vinaterías, depósitos de cerveza, tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), tiendas de artículos sexuales para adultos, compraventa de material de desperdicios no industriales susceptibles de reciclaje (únicamente separación), instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial; tiendas de autoservicio, plazas comerciales, centros comerciales y tiendas departamentales con o sin venta de bebidas alcohólicas.',
      'Servicios': 'Lavanderías, tintorerías y planchadurías, sastrerías, talleres de reparación de ropa y calzado, estudio y laboratorio fotográfico, impresión digital y tatuajes, sala de belleza, peluquerías, estéticas, barbería con venta de productos afines con o sin venta de alimentos y bebidas no alcohólicas, spa, tratamientos estéticos, centros de bronceado, centros de masaje, sanitarios públicos, regaderas, sauna y salas de vapor, servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, mantenimiento y servicios de inmuebles, taller de reparación de electrodomésticos y electrónicos, servicios y/o taller de impresión.',
      'Alimentos Preparados': 'Restaurantes, cafeterías y venta de alimentos con servicio en el auto (sin venta de bebidas alcohólicas), venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental; loncherías, fondas, cafeterías, taquerías o restaurantes con venta de bebidas alcohólicas con o sin música en vivo; vinatería y charcutería con o sin venta de alimentos con o sin degustación; preparación de alimentos para servicios de banquetes.',
      'Alojamiento': 'Albergues, hostales, casas de huéspedes, hoteles, moteles.',
      'Entretenimiento': 'Auditorios, teatros, cines, salas de concierto, cinetecas, autocinemas, centros de entretenimiento tecnológicos, circos, arenas para eventos culturales y/o artísticos, espacios de entretenimiento de videojuegos y/o realidad virtual, centros culturales, casa de cultura, centros de convenciones, teatros al aire libre y ferias; cantinas, bares, cervecerías, pulquerías, mezcalerías, centro botanero sin música en vivo y/o ambiental; cantinas, bares, cervecerías, pulquerías, mezcalerías, karaokes con música en vivo y/o ambiental; centros nocturnos y discotecas; salones de baile; banquetes, eventos, fiestas y fiestas infantiles (con o sin consumo de bebidas alcohólicas); clubes sociales; salones de usos múltiples con o sin venta y/o consumo de bebidas alcohólicas; centros comunitarios.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra; taller de reparación de maquinaria para la construcción; venta de albercas, productos y/o equipos para albercas.',
      'Vehículos': 'Venta, renta y distribución de vehículos, motocicletas y maquinaria ligera; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios sin taller de reparación; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios con taller de reparación; venta de refacciones y accesorios para la industria y el comercio; renta y venta de maquinaria y vehículos pesados (grúas, trascabos, plantas de soldar, plantas de luz, bombas industriales y motobombas); taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados (debiendo incluir la zona de taller, reparaciones y maniobras al interior del predio); autolavado, estética automotriz; centros de carga de vehículos eléctricos; estaciones de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Asistencia': 'Instalaciones de asistencia, centros de integración, asociaciones de protección, orfanatos, asilos de ancianos, casa de día para adultos mayores y casa de cuna, estancias para adultos mayores, estancias para personas neurodivergentes y/o diversidad funcional, estancia para personas con problemas visuales, auditivos y enfermedades crónicas.',
      'Asistencia Animal': 'Veterinarias, estéticas caninas (salones de corte), dispensarios veterinarios, farmacias veterinarias, tiendas de animales y accesorios para animales, clínicas veterinarias sin hospitalización ni albergue, hospitales veterinarios, centros de adiestramiento canino sin albergue.',
      'Recreación y Deportes': 'Club campestre y club de golf, instalaciones para espectáculos deportivos (arenas, estadios, hipódromos, autódromos, galgódromos, plazas de toros, lienzos charros e instalaciones para jaripeos), canchas deportivas, albercas, escuelas de natación, balnearios, centros deportivos, pistas de patinaje, práctica de golf y squash, parques públicos y sus instalaciones deportivas y recreativas, campo de gotcha y campos de tiro, campo de práctica de golf, parque temático, pista de kartismo y go karts, muros de escalada y salón de trampolines, salón de entretenimiento y destreza de actividades físicas, salas de gimnasia, gimnasio, acondicionamiento físico, danza y actividades físicas, salones de yoga, tai chi y meditación; boliche, billar y juegos de mesa sin venta y/o consumo de bebidas alcohólicas; boliche, billar y juegos de mesa con venta y/o consumo de bebidas alcohólicas; juegos electrónicos, máquinas de videojuegos, entretenimiento (juegos de habilidades y/o destreza, no de azar); plazas públicas y explanadas.',
      'Administración': 'Oficinas de instituciones de asistencia; oficinas y despachos de servicios profesionales, de consultoría, notariales, jurídicos, aduanales, financieros, contables, auditoría; agencias matrimoniales, de viajes, noticias, publicidad, relaciones públicas, cobranzas, colocación y administración de personal; oficinas de gobierno en general, de organismos gremiales y organizaciones civiles, políticas, culturales, deportivas, recreativas y religiosas; oficinas gubernamentales, diplomáticas y consulares; sucursales bancarias, casa de empeño, casa de cambio y casa de bolsa; cajeros automáticos; mini bodega de almacenamiento de artículos no perecederos con oficina.',
      'Almacenamiento y Abasto': 'Bodegas de acopio de productos no perecederos (con o sin oficinas), mercado o tianguis.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía; agencia de correos, telégrafos y teléfonos; centrales telefónicas y/o de telecomunicación con o sin servicio al público; estación de radio o TV sin auditorio; estación de radio o TV con auditorio; estudios cinematográficos, audiovisuales, musicales, digitales y de grabación.',
      'Transporte': 'Servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos, encierro y mantenimiento de vehículos, pensiones de automóviles (corralón) y patio de maniobras, helipuertos, estaciones de transporte intermodal.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, tribunales y juzgados, central de emergencias y estación de ambulancias.',
      'Microindustria': 'Producción artesanal y microindustrial de alimentos (tortillerías, panadería, repostería y pastelería); imprenta; talleres de herrería, maderería, cancelería, vidriería, ebanistería, talabartería, tapicería, tornos (reparación), suajados, carpintería, soldadura y artículos de aluminio; confección de prendas de vestir, calzado y bolsas (sastrería, casas de moda); elaboración de piezas de joyería y orfebrería y labrado.',
      'Industria en General': 'Edición e impresión de periódicos, revistas y libros; corrección de estilo y composición tipográfica; encuadernación; producción de fotograbados, clichés, placas tipográficas, placas de offset y litografía; sellos metálicos y de goma; materiales para fotocomposición a nivel microindustrial o artesanal; fotolito.',
      'Instalaciones Religiosas': 'Templos y lugares para el culto, seminarios y conventos.',
      'Mortuorio': 'Velatorios y agencias funerarias.',
      'Agropecuario': 'Viveros e invernaderos para producción de plantas, vegetales, pastos y árboles frutales; huertas.',
    },
  },
  'HC-Mn': {
    'HC — Habitacional con Comercio': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Educación': 'Guarderías, jardines de niños, preescolar, estancia infantil, escuelas primarias, secundarias, técnicas y telesecundarias, preparatorias, vocacionales, bachilleratos técnicos, escuelas de capacitación, educación semi-presencial y academias, politécnicos, sistemas tecnológicos, universidades, escuelas normales, centros de estudios de postgrado y semi presencial, centros y laboratorios de investigación, oficinas con servicios de educación virtual o a distancia, galerías de arte, centros de exposiciones temporales, museos y planetarios, centros procesadores de información y centros de información, bibliotecas, hemerotecas y ludotecas.',
      'Salud': 'Consultorios para odontólogos, oftalmólogos, quiroprácticos, nutriólogos, psicólogos y médicos en general; consultorios de atención de adicciones, planificación familiar, terapia ocupacional y del habla y laboratorios de análisis clínicos; medicina alternativa, centros de rehabilitación de alcohólicos y adicciones, clínicas para el tratamiento en adicciones y/o trastornos de salud mental, centro de acuaterapia, centros de salud, clínicas de emergencia y clínicas generales, clínicas ambulatorias, clínicas de cuidado corporal, centros de tomas de muestra para análisis clínicos con o sin laboratorio y centro médico, hospital general, de urgencias, de especialidades, hospital psiquiátrico, centros de hemodiálisis, tratamiento de quimioterapia y radioterapia, centro de tratamiento de enfermedades crónicas.',
      'Comercio': 'Venta o renta de ropa y calzado, mercerías y boneterías, artículos domésticos y de limpieza, libros o revistas, artículos fotográficos y de copiado, productos homeopáticos, artesanías, cuadros y marcos, artículos religiosos, venta de muebles, mueblerías, venta de artículos musicales e instrumentos musicales, artículos para fiestas, papelerías y fotocopias, juguetería, útiles escolares, de oficina y de dibujo, venta de artículos impresos, lotería y pronósticos deportivos, deportes, equipos para excursionismo, artículos de plástico y desechables, joyerías y relojerías, paneles solares y sus complementos, venta de productos de limpieza por medios automatizados, pinturas y tlapalería, tapicerías, cortinas, malla sombras, regalos, florería, ferreterías, venta de carbón, farmacias, boticas, medicina alternativa y/o tradicional, perfumerías y cosméticos, instrumental médico, concentradores de oxígeno, venta de tanques de oxígeno medicinal e industria, frutas y legumbres, venta de pan y pasteles, misceláneas sin venta de bebidas alcohólicas, carnicerías, pollerías y pescaderías, rosticerías y venta de tamales, lecherías, cremerías, embutidos y salchichonerías, huevo al menudeo, paleterías, neverías y dulcerías, cocina económica (solo para llevar), venta de agua a granel purificada por medios automatizados, venta de granos, semillas, forrajes, chiles y molinos de nixtamal, depósito de venta de bebidas no alcohólicas, viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles, tienda abarrotes, misceláneas, vinaterías, depósitos de cerveza, tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), tiendas de artículos sexuales para adultos, compraventa de material de desperdicios no industriales susceptibles de reciclaje (únicamente separación), instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial; tiendas de autoservicio, plazas comerciales, centros comerciales y tiendas departamentales con o sin venta de bebidas alcohólicas.',
      'Servicios': 'Lavanderías, tintorerías y planchadurías, sastrerías, talleres de reparación de ropa y calzado, estudio y laboratorio fotográfico, impresión digital y tatuajes, sala de belleza, peluquerías, estéticas, barbería con venta de productos afines con o sin venta de alimentos y bebidas no alcohólicas, spa, tratamientos estéticos, centros de bronceado, centros de masaje, sanitarios públicos, regaderas, sauna y salas de vapor, servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, mantenimiento y servicios de inmuebles, taller de reparación de electrodomésticos y electrónicos, servicios y/o taller de impresión.',
      'Alimentos Preparados': 'Restaurantes, cafeterías y venta de alimentos con servicio en el auto (sin venta de bebidas alcohólicas), venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental; loncherías, fondas, cafeterías, taquerías o restaurantes con venta de bebidas alcohólicas con o sin música en vivo; vinatería y charcutería con o sin venta de alimentos con o sin degustación; preparación de alimentos para servicios de banquetes.',
      'Alojamiento': 'Albergues, hostales, casas de huéspedes, hoteles, moteles.',
      'Entretenimiento': 'Auditorios, teatros, cines, salas de concierto, cinetecas, autocinemas, centros de entretenimiento tecnológicos, circos, arenas para eventos culturales y/o artísticos, espacios de entretenimiento de videojuegos y/o realidad virtual, centros culturales, casa de cultura, centros de convenciones, teatros al aire libre y ferias; cantinas, bares, cervecerías, pulquerías, mezcalerías, centro botanero sin música en vivo y/o ambiental; cantinas, bares, cervecerías, pulquerías, mezcalerías, karaokes con música en vivo y/o ambiental; centros nocturnos y discotecas; salones de baile; banquetes, eventos, fiestas y fiestas infantiles (con o sin consumo de bebidas alcohólicas); clubes sociales; salones de usos múltiples con o sin venta y/o consumo de bebidas alcohólicas; centros comunitarios.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra; taller de reparación de maquinaria para la construcción; venta de albercas, productos y/o equipos para albercas.',
      'Vehículos': 'Venta, renta y distribución de vehículos, motocicletas y maquinaria ligera; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios sin taller de reparación; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios con taller de reparación; venta de refacciones y accesorios para la industria y el comercio; renta y venta de maquinaria y vehículos pesados (grúas, trascabos, plantas de soldar, plantas de luz, bombas industriales y motobombas); taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados (debiendo incluir la zona de taller, reparaciones y maniobras al interior del predio); autolavado, estética automotriz; centros de carga de vehículos eléctricos; estaciones de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Asistencia': 'Instalaciones de asistencia, centros de integración, asociaciones de protección, orfanatos, asilos de ancianos, casa de día para adultos mayores y casa de cuna, estancias para adultos mayores, estancias para personas neurodivergentes y/o diversidad funcional, estancia para personas con problemas visuales, auditivos y enfermedades crónicas.',
      'Asistencia Animal': 'Veterinarias, estéticas caninas (salones de corte), dispensarios veterinarios, farmacias veterinarias, tiendas de animales y accesorios para animales, clínicas veterinarias sin hospitalización ni albergue, hospitales veterinarios, centros de adiestramiento canino sin albergue.',
      'Recreación y Deportes': 'Club campestre y club de golf, instalaciones para espectáculos deportivos (arenas, estadios, hipódromos, autódromos, galgódromos, plazas de toros, lienzos charros e instalaciones para jaripeos), canchas deportivas, albercas, escuelas de natación, balnearios, centros deportivos, pistas de patinaje, práctica de golf y squash, parques públicos y sus instalaciones deportivas y recreativas, campo de gotcha y campos de tiro, campo de práctica de golf, parque temático, pista de kartismo y go karts, muros de escalada y salón de trampolines, salón de entretenimiento y destreza de actividades físicas, salas de gimnasia, gimnasio, acondicionamiento físico, danza y actividades físicas, salones de yoga, tai chi y meditación; boliche, billar y juegos de mesa sin venta y/o consumo de bebidas alcohólicas; boliche, billar y juegos de mesa con venta y/o consumo de bebidas alcohólicas; juegos electrónicos, máquinas de videojuegos, entretenimiento (juegos de habilidades y/o destreza, no de azar); plazas públicas y explanadas.',
      'Administración': 'Oficinas de instituciones de asistencia; oficinas y despachos de servicios profesionales, de consultoría, notariales, jurídicos, aduanales, financieros, contables, auditoría; agencias matrimoniales, de viajes, noticias, publicidad, relaciones públicas, cobranzas, colocación y administración de personal; oficinas de gobierno en general, de organismos gremiales y organizaciones civiles, políticas, culturales, deportivas, recreativas y religiosas; oficinas gubernamentales, diplomáticas y consulares; sucursales bancarias, casa de empeño, casa de cambio y casa de bolsa; cajeros automáticos; mini bodega de almacenamiento de artículos no perecederos con oficina.',
      'Almacenamiento y Abasto': 'Bodegas de acopio de productos no perecederos (con o sin oficinas), mercado o tianguis.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía; agencia de correos, telégrafos y teléfonos; centrales telefónicas y/o de telecomunicación con o sin servicio al público; estación de radio o TV sin auditorio; estación de radio o TV con auditorio; estudios cinematográficos, audiovisuales, musicales, digitales y de grabación.',
      'Transporte': 'Servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos, encierro y mantenimiento de vehículos, pensiones de automóviles (corralón) y patio de maniobras, helipuertos, estaciones de transporte intermodal.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, tribunales y juzgados, central de emergencias y estación de ambulancias.',
      'Microindustria': 'Producción artesanal y microindustrial de alimentos (tortillerías, panadería, repostería y pastelería); imprenta; talleres de herrería, maderería, cancelería, vidriería, ebanistería, talabartería, tapicería, tornos (reparación), suajados, carpintería, soldadura y artículos de aluminio; confección de prendas de vestir, calzado y bolsas (sastrería, casas de moda); elaboración de piezas de joyería y orfebrería y labrado.',
      'Industria en General': 'Edición e impresión de periódicos, revistas y libros; corrección de estilo y composición tipográfica; encuadernación; producción de fotograbados, clichés, placas tipográficas, placas de offset y litografía; sellos metálicos y de goma; materiales para fotocomposición a nivel microindustrial o artesanal; fotolito.',
      'Instalaciones Religiosas': 'Templos y lugares para el culto, seminarios y conventos.',
      'Mortuorio': 'Velatorios y agencias funerarias.',
      'Agropecuario': 'Viveros e invernaderos para producción de plantas, vegetales, pastos y árboles frutales; huertas.',
    },
  },
  'HMM-At': {
    'HMM — Habitacional Mixto Medio': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Educación': 'Centros de desarrollo infantil, centros de educación neurodivergente y/o diversidad funcional, guarderías, jardines de niños, preescolar, estancia infantil, escuelas primarias, secundarias, técnicas y telesecundarias, preparatorias, vocacionales, bachilleratos técnicos, escuelas de capacitación, educación semi-presencial y academias, politécnicos, sistemas tecnológicos, universidades, escuelas normales, centros de estudios de postgrado y semi presencial, centros y laboratorios de investigación, oficinas con servicios de educación virtual o a distancia, galerías de arte, centros de exposiciones temporales, museos y planetarios, centros procesadores de información y centros de información, bibliotecas, hemerotecas y ludotecas.',
      'Salud': 'Consultorios para odontólogos, oftalmólogos, quiroprácticos, nutriólogos, psicólogos y médicos en general; consultorios de atención de adicciones, planificación familiar, terapia ocupacional y del habla y laboratorios de análisis clínicos; medicina alternativa, centros de rehabilitación de alcohólicos y adicciones, clínicas para el tratamiento en adicciones y/o trastornos de salud mental, centro de acuaterapia, centros de salud, clínicas de emergencia y clínicas generales, clínicas ambulatorias, clínicas de cuidado corporal, centros de tomas de muestra para análisis clínicos con o sin laboratorio y centro médico; centros de hemodiálisis, tratamiento de quimioterapia y radioterapia; centro de tratamiento de enfermedades crónicas.',
      'Comercio': 'Venta o renta de ropa y calzado, mercerías y boneterías, artículos domésticos y de limpieza, libros o revistas, artículos fotográficos y de copiado, productos homeopáticos, artesanías, cuadros y marcos, artículos religiosos, venta de muebles, mueblerías, venta de artículos musicales e instrumentos musicales, artículos para fiestas, papelerías y fotocopias, juguetería, útiles escolares, de oficina y de dibujo, venta de artículos impresos, lotería y pronósticos deportivos, deportes, equipos para excursionismo, artículos de plástico y desechables, joyerías y relojerías, paneles solares y sus complementos, venta de productos de limpieza por medios automatizados, pinturas y tlapalería, tapicerías, cortinas, malla sombras, regalos, florería, ferreterías, venta de carbón, farmacias, boticas, medicina alternativa y/o tradicional, perfumerías y cosméticos, instrumental médico, concentradores de oxígeno, venta de tanques de oxígeno medicinal e industria, frutas y legumbres, venta de pan y pasteles, misceláneas sin venta de bebidas alcohólicas, carnicerías, pollerías y pescaderías, rosticerías y venta de tamales, lecherías, cremerías, embutidos y salchichonerías, huevo al menudeo, paleterías, neverías y dulcerías, cocina económica (solo para llevar), venta de agua a granel purificada por medios automatizados, venta de granos, semillas, forrajes, chiles y molinos de nixtamal, depósito de venta de bebidas no alcohólicas, viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles, tienda abarrotes, misceláneas, vinaterías, depósitos de cerveza, tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), tiendas de artículos sexuales para adultos, instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial.',
      'Servicios': 'Lavanderías, tintorerías y planchadurías, sastrerías, talleres de reparación de ropa y calzado, estudio y laboratorio fotográfico, impresión digital y tatuajes, sala de belleza, peluquerías, estéticas, barbería con venta de productos afines con o sin venta de alimentos y bebidas no alcohólicas, spa, tratamientos estéticos, centros de bronceado, centros de masaje, sanitarios públicos, regaderas, sauna y salas de vapor, servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, mantenimiento y servicios de inmuebles, taller de reparación de electrodomésticos y electrónicos, servicios y/o taller de impresión.',
      'Alimentos Preparados': 'Venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental; vinatería y charcutería con o sin venta de alimentos con o sin degustación; preparación de alimentos para servicios de banquetes.',
      'Alojamiento': 'Albergues, hostales, casas de huéspedes.',
      'Entretenimiento': 'Centros culturales, casa de cultura, salones de baile, banquetes, eventos, fiestas y fiestas infantiles (con o sin consumo de bebidas alcohólicas), centros comunitarios.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra.',
      'Vehículos': 'Venta, renta y distribución de vehículos, motocicletas y maquinaria ligera; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios sin taller de reparación; venta de refacciones y accesorios para la industria y el comercio; taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados (debiendo incluir la zona de taller, reparaciones y maniobras al interior del predio); autolavado, estética automotriz; centros de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Asistencia': 'Instalaciones de asistencia, centros de integración, asociaciones de protección, orfanatos, asilos de ancianos, casa de día para adultos mayores y casa de cuna, estancias para adultos mayores, estancias para personas neurodivergentes y/o diversidad funcional, estancia para personas con problemas visuales, auditivos y enfermedades crónicas.',
      'Asistencia Animal': 'Veterinarias, estéticas caninas (salones de corte), dispensarios veterinarios, farmacias veterinarias, tiendas de animales y accesorios para animales, clínicas veterinarias sin hospitalización ni albergue.',
      'Recreación y Deportes': 'Club campestre y club de golf, canchas deportivas, albercas, escuelas de natación, balnearios, centros deportivos, pistas de patinaje, práctica de golf y squash, parques públicos y sus instalaciones deportivas y recreativas, salas de gimnasia, gimnasio, acondicionamiento físico, danza y actividades físicas, salones de yoga, tai chi y meditación; entretenimiento (juegos de habilidades y/o destreza, no de azar); plazas públicas y explanadas.',
      'Administración': 'Oficinas de instituciones de asistencia; oficinas y despachos de servicios profesionales, de consultoría, notariales, jurídicos, aduanales, financieros, contables, auditoría; agencias matrimoniales, de viajes, noticias, publicidad, relaciones públicas, cobranzas, colocación y administración de personal; oficinas de gobierno en general, de organismos gremiales y organizaciones civiles, políticas, culturales, deportivas, recreativas y religiosas; oficinas gubernamentales, diplomáticas y consulares; sucursales bancarias, casa de empeño, casa de cambio y casa de bolsa; cajeros automáticos.',
      'Almacenamiento y Abasto': 'Mercado o tianguis.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía; agencia de correos, telégrafos y teléfonos; estación de radio o TV sin auditorio.',
      'Transporte': 'Servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, tribunales y juzgados, central de emergencias y estación de ambulancias.',
      'Microindustria': 'Producción artesanal y microindustrial de alimentos (tortillerías, panadería, repostería y pastelería); imprenta; talleres de herrería, maderería, cancelería, vidriería, ebanistería, talabartería, tapicería, tornos (reparación), suajados, carpintería, soldadura y artículos de aluminio; confección de prendas de vestir, calzado y bolsas (sastrería, casas de moda); elaboración de piezas de joyería y orfebrería y labrado.',
      'Instalaciones Religiosas': 'Templos y lugares para el culto.',
      'Mortuorio': 'Velatorios y agencias funerarias.',
    },
  },
  'HMM-Md': {
    'HMM — Habitacional Mixto Medio': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Educación': 'Centros de desarrollo infantil, centros de educación neurodivergente y/o diversidad funcional, guarderías, jardines de niños, preescolar, estancia infantil, escuelas primarias, secundarias, técnicas y telesecundarias, preparatorias, vocacionales, bachilleratos técnicos, escuelas de capacitación, educación semi-presencial y academias, politécnicos, sistemas tecnológicos, universidades, escuelas normales, centros de estudios de postgrado y semi presencial, centros y laboratorios de investigación, oficinas con servicios de educación virtual o a distancia, galerías de arte, centros de exposiciones temporales, museos y planetarios, centros procesadores de información y centros de información, bibliotecas, hemerotecas y ludotecas.',
      'Salud': 'Consultorios para odontólogos, oftalmólogos, quiroprácticos, nutriólogos, psicólogos y médicos en general; consultorios de atención de adicciones, planificación familiar, terapia ocupacional y del habla y laboratorios de análisis clínicos; medicina alternativa, centros de rehabilitación de alcohólicos y adicciones, clínicas para el tratamiento en adicciones y/o trastornos de salud mental, centro de acuaterapia, centros de salud, clínicas de emergencia y clínicas generales, clínicas ambulatorias, clínicas de cuidado corporal, centros de tomas de muestra para análisis clínicos con o sin laboratorio y centro médico; centros de hemodiálisis, tratamiento de quimioterapia y radioterapia; centro de tratamiento de enfermedades crónicas.',
      'Comercio': 'Venta o renta de ropa y calzado, mercerías y boneterías, artículos domésticos y de limpieza, libros o revistas, artículos fotográficos y de copiado, productos homeopáticos, artesanías, cuadros y marcos, artículos religiosos, venta de muebles, mueblerías, venta de artículos musicales e instrumentos musicales, artículos para fiestas, papelerías y fotocopias, juguetería, útiles escolares, de oficina y de dibujo, venta de artículos impresos, lotería y pronósticos deportivos, deportes, equipos para excursionismo, artículos de plástico y desechables, joyerías y relojerías, paneles solares y sus complementos, venta de productos de limpieza por medios automatizados, pinturas y tlapalería, tapicerías, cortinas, malla sombras, regalos, florería, ferreterías, venta de carbón, farmacias, boticas, medicina alternativa y/o tradicional, perfumerías y cosméticos, instrumental médico, concentradores de oxígeno, venta de tanques de oxígeno medicinal e industria, frutas y legumbres, venta de pan y pasteles, misceláneas sin venta de bebidas alcohólicas, carnicerías, pollerías y pescaderías, rosticerías y venta de tamales, lecherías, cremerías, embutidos y salchichonerías, huevo al menudeo, paleterías, neverías y dulcerías, cocina económica (solo para llevar), venta de agua a granel purificada por medios automatizados, venta de granos, semillas, forrajes, chiles y molinos de nixtamal, depósito de venta de bebidas no alcohólicas, viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles, tienda abarrotes, misceláneas, vinaterías, depósitos de cerveza, tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), tiendas de artículos sexuales para adultos, instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial.',
      'Servicios': 'Lavanderías, tintorerías y planchadurías, sastrerías, talleres de reparación de ropa y calzado, estudio y laboratorio fotográfico, impresión digital y tatuajes, sala de belleza, peluquerías, estéticas, barbería con venta de productos afines con o sin venta de alimentos y bebidas no alcohólicas, spa, tratamientos estéticos, centros de bronceado, centros de masaje, sanitarios públicos, regaderas, sauna y salas de vapor, servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, mantenimiento y servicios de inmuebles, taller de reparación de electrodomésticos y electrónicos, servicios y/o taller de impresión.',
      'Alimentos Preparados': 'Venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental; vinatería y charcutería con o sin venta de alimentos con o sin degustación; preparación de alimentos para servicios de banquetes.',
      'Alojamiento': 'Albergues, hostales, casas de huéspedes.',
      'Entretenimiento': 'Centros culturales, casa de cultura, salones de baile, banquetes, eventos, fiestas y fiestas infantiles (con o sin consumo de bebidas alcohólicas), centros comunitarios.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra.',
      'Vehículos': 'Venta, renta y distribución de vehículos, motocicletas y maquinaria ligera; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios sin taller de reparación; venta de refacciones y accesorios para la industria y el comercio; taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados (debiendo incluir la zona de taller, reparaciones y maniobras al interior del predio); autolavado, estética automotriz; centros de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Asistencia': 'Instalaciones de asistencia, centros de integración, asociaciones de protección, orfanatos, asilos de ancianos, casa de día para adultos mayores y casa de cuna, estancias para adultos mayores, estancias para personas neurodivergentes y/o diversidad funcional, estancia para personas con problemas visuales, auditivos y enfermedades crónicas.',
      'Asistencia Animal': 'Veterinarias, estéticas caninas (salones de corte), dispensarios veterinarios, farmacias veterinarias, tiendas de animales y accesorios para animales, clínicas veterinarias sin hospitalización ni albergue.',
      'Recreación y Deportes': 'Club campestre y club de golf, canchas deportivas, albercas, escuelas de natación, balnearios, centros deportivos, pistas de patinaje, práctica de golf y squash, parques públicos y sus instalaciones deportivas y recreativas, salas de gimnasia, gimnasio, acondicionamiento físico, danza y actividades físicas, salones de yoga, tai chi y meditación; entretenimiento (juegos de habilidades y/o destreza, no de azar); plazas públicas y explanadas.',
      'Administración': 'Oficinas de instituciones de asistencia; oficinas y despachos de servicios profesionales, de consultoría, notariales, jurídicos, aduanales, financieros, contables, auditoría; agencias matrimoniales, de viajes, noticias, publicidad, relaciones públicas, cobranzas, colocación y administración de personal; oficinas de gobierno en general, de organismos gremiales y organizaciones civiles, políticas, culturales, deportivas, recreativas y religiosas; oficinas gubernamentales, diplomáticas y consulares; sucursales bancarias, casa de empeño, casa de cambio y casa de bolsa; cajeros automáticos.',
      'Almacenamiento y Abasto': 'Mercado o tianguis.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía; agencia de correos, telégrafos y teléfonos; estación de radio o TV sin auditorio.',
      'Transporte': 'Servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, tribunales y juzgados, central de emergencias y estación de ambulancias.',
      'Microindustria': 'Producción artesanal y microindustrial de alimentos (tortillerías, panadería, repostería y pastelería); imprenta; talleres de herrería, maderería, cancelería, vidriería, ebanistería, talabartería, tapicería, tornos (reparación), suajados, carpintería, soldadura y artículos de aluminio; confección de prendas de vestir, calzado y bolsas (sastrería, casas de moda); elaboración de piezas de joyería y orfebrería y labrado.',
      'Instalaciones Religiosas': 'Templos y lugares para el culto.',
      'Mortuorio': 'Velatorios y agencias funerarias.',
    },
  },
  'HM-Bj': {
    'HM — Habitacional Mixto': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Educación': 'Centros de desarrollo infantil, centros de educación neurodivergente y/o diversidad funcional, guarderías, jardines de niños, preescolar, estancia infantil, escuelas primarias, secundarias, técnicas y telesecundarias, preparatorias, vocacionales, bachilleratos técnicos, escuelas de capacitación, educación semi-presencial y academias, politécnicos, sistemas tecnológicos, universidades, escuelas normales, centros de estudios de postgrado y semi presencial, centros y laboratorios de investigación, oficinas con servicios de educación virtual o a distancia, galerías de arte, centros de exposiciones temporales, museos y planetarios, bibliotecas, hemerotecas y ludotecas.',
      'Salud': 'Consultorios para odontólogos, oftalmólogos, quiroprácticos, nutriólogos, psicólogos y médicos en general; consultorios de atención de adicciones, planificación familiar, terapia ocupacional y del habla y laboratorios de análisis clínicos; medicina alternativa, centros de rehabilitación de alcohólicos y adicciones, clínicas para el tratamiento en adicciones y/o trastornos de salud mental, centro de acuaterapia, centros de salud, clínicas de emergencia y clínicas generales, clínicas ambulatorias, clínicas de cuidado corporal, centros de tomas de muestra para análisis clínicos con o sin laboratorio y centro médico.',
      'Comercio': 'Venta o renta de ropa y calzado, mercerías y boneterías, artículos domésticos y de limpieza, libros o revistas, artículos fotográficos y de copiado, productos homeopáticos, artesanías, cuadros y marcos, artículos religiosos, venta de muebles, mueblerías, venta de artículos musicales e instrumentos musicales, artículos para fiestas, papelerías y fotocopias, juguetería, útiles escolares, de oficina y de dibujo, venta de artículos impresos, lotería y pronósticos deportivos, deportes, equipos para excursionismo, artículos de plástico y desechables, joyerías y relojerías, paneles solares y sus complementos, pinturas y tlapalería, tapicerías, cortinas, malla sombras, regalos, florería, ferreterías, venta de carbón, farmacias, boticas, medicina alternativa y/o tradicional, perfumerías y cosméticos, instrumental médico, concentradores de oxígeno, frutas y legumbres, venta de pan y pasteles, misceláneas sin venta de bebidas alcohólicas, carnicerías, pollerías y pescaderías, rosticerías y venta de tamales, lecherías, cremerías, embutidos y salchichonerías, huevo al menudeo, paleterías, neverías y dulcerías, cocina económica (solo para llevar), venta de agua a granel purificada por medios automatizados, venta de granos, semillas, forrajes, chiles y molinos de nixtamal, depósito de venta de bebidas no alcohólicas, viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles, tienda abarrotes, misceláneas, vinaterías, depósitos de cerveza, tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), tiendas de artículos sexuales para adultos, instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial.',
      'Servicios': 'Lavanderías, tintorerías y planchadurías, sastrerías, talleres de reparación de ropa y calzado, estudio y laboratorio fotográfico, impresión digital y tatuajes, sala de belleza, peluquerías, estéticas, barbería con venta de productos afines con o sin venta de alimentos y bebidas no alcohólicas, spa, tratamientos estéticos, centros de bronceado, centros de masaje, sanitarios públicos, regaderas, sauna y salas de vapor, servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, mantenimiento y servicios de inmuebles, taller de reparación de electrodomésticos y electrónicos, servicios y/o taller de impresión.',
      'Alimentos Preparados': 'Venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental; preparación de alimentos para servicios de banquetes.',
      'Alojamiento': 'Albergues, hostales, casas de huéspedes.',
      'Entretenimiento': 'Centros culturales, casa de cultura, centros comunitarios.',
      'Vehículos': 'Venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios para vehículos, motocicletas y bicicletas sin taller de reparación; centros de carga de vehículos eléctricos.',
      'Asistencia': 'Instalaciones de asistencia, centros de integración, asociaciones de protección, orfanatos, asilos de ancianos, casa de día para adultos mayores y casa de cuna, estancias para adultos mayores, estancias para personas neurodivergentes y/o diversidad funcional, estancia para personas con problemas visuales, auditivos y enfermedades crónicas.',
      'Recreación y Deportes': 'Club campestre y club de golf, parques públicos y sus instalaciones deportivas y recreativas, salones de yoga, tai chi y meditación; entretenimiento (juegos de habilidades y/o destreza, no de azar); plazas públicas y explanadas.',
      'Administración': 'Oficinas de instituciones de asistencia; oficinas y despachos de servicios profesionales, de consultoría, notariales, jurídicos, aduanales, financieros, contables, auditoría; agencias matrimoniales, de viajes, noticias, publicidad, relaciones públicas, cobranzas, colocación y administración de personal; oficinas de gobierno en general, de organismos gremiales y organizaciones civiles, políticas, culturales, deportivas, recreativas y religiosas; cajeros automáticos.',
      'Almacenamiento y Abasto': 'Mercado o tianguis.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; agencia de correos, telégrafos y teléfonos; estación de radio o TV sin auditorio.',
      'Transporte': 'Estacionamientos privados o públicos.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público.',
      'Microindustria': 'Producción artesanal y microindustrial de alimentos (tortillerías, panadería, repostería y pastelería).',
      'Instalaciones Religiosas': 'Templos y lugares para el culto.',
    },
  },
  'HR': {
    'HR — Habitacional Rural': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Educación': 'Centros de desarrollo infantil, centros de educación neurodivergente y/o diversidad funcional, guarderías, jardines de niños, preescolar, estancia infantil, escuelas primarias, secundarias, técnicas y telesecundarias, preparatorias, vocacionales, bachilleratos técnicos, escuelas de capacitación, educación semi-presencial y academias, politécnicos, sistemas tecnológicos, universidades, escuelas normales, centros de estudios de postgrado y semi presencial, centros y laboratorios de investigación, oficinas con servicios de educación virtual o a distancia, jardines botánicos, galerías de arte, centros de exposiciones temporales, museos y planetarios, bibliotecas, hemerotecas y ludotecas.',
      'Salud': 'Consultorios para odontólogos, oftalmólogos, quiroprácticos, nutriólogos, psicólogos y médicos en general; consultorios de atención de adicciones, planificación familiar, terapia ocupacional y del habla y laboratorios de análisis clínicos; medicina alternativa, centros de rehabilitación de alcohólicos y adicciones; centro de acuaterapia, centros de salud, clínicas de emergencia y clínicas generales, clínicas ambulatorias, clínicas de cuidado corporal, centros de tomas de muestra para análisis clínicos con o sin laboratorio y centro médico; centro de tratamiento de enfermedades crónicas.',
      'Comercio': 'Venta o renta de ropa y calzado, mercerías y boneterías, artículos domésticos y de limpieza, libros o revistas, artículos fotográficos y de copiado, productos homeopáticos, artesanías, cuadros y marcos, artículos religiosos, venta de muebles, mueblerías, venta de artículos musicales e instrumentos musicales, artículos para fiestas, papelerías y fotocopias, juguetería, útiles escolares, de oficina y de dibujo, venta de artículos impresos, lotería y pronósticos deportivos, deportes, equipos para excursionismo, artículos de plástico y desechables, joyerías y relojerías, paneles solares y sus complementos, pinturas y tlapalería, tapicerías, cortinas, malla sombras, regalos, florería, ferreterías, venta de carbón, farmacias, boticas, medicina alternativa y/o tradicional, perfumerías y cosméticos, instrumental médico, concentradores de oxígeno, frutas y legumbres, venta de pan y pasteles, misceláneas sin venta de bebidas alcohólicas, carnicerías, pollerías y pescaderías, rosticerías y venta de tamales, lecherías, cremerías, embutidos y salchichonerías, huevo al menudeo, paleterías, neverías y dulcerías, cocina económica (solo para llevar), venta de agua a granel purificada por medios automatizados, venta de granos, semillas, forrajes, chiles y molinos de nixtamal, depósito de venta de bebidas no alcohólicas, viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles, tienda abarrotes, misceláneas, vinaterías, depósitos de cerveza, tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), tiendas de artículos sexuales para adultos, compraventa de material de desperdicios no industriales susceptibles de reciclaje (únicamente separación), instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial.',
      'Servicios': 'Lavanderías, tintorerías y planchadurías, sastrerías, talleres de reparación de ropa y calzado, estudio y laboratorio fotográfico, impresión digital y tatuajes, sala de belleza, peluquerías, estéticas, barbería con venta de productos afines con o sin venta de alimentos y bebidas no alcohólicas, spa, tratamientos estéticos, centros de bronceado, centros de masaje, servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, mantenimiento y servicios de inmuebles, taller de reparación de electrodomésticos y electrónicos, servicios y/o taller de impresión.',
      'Alimentos Preparados': 'Restaurantes, cafeterías y venta de alimentos con servicio en el auto (sin venta de bebidas alcohólicas), venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental; loncherías, fondas, cafeterías, taquerías o restaurantes con venta de bebidas alcohólicas con o sin música en vivo; preparación de alimentos para servicios de banquetes.',
      'Alojamiento': 'Albergues, hostales, casas de huéspedes.',
      'Entretenimiento': 'Centros culturales, casa de cultura, teatros al aire libre y ferias, salones de baile, banquetes, eventos, fiestas y fiestas infantiles (con o sin consumo de bebidas alcohólicas), centros comunitarios.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra.',
      'Vehículos': 'Venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios sin taller de reparación; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios con taller de reparación; venta de refacciones y accesorios para la industria y el comercio; taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados (debiendo incluir la zona de taller, reparaciones y maniobras al interior del predio); autolavado, estética automotriz; centros de carga de vehículos eléctricos; estaciones de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Asistencia': 'Instalaciones de asistencia, centros de integración, asociaciones de protección, orfanatos, asilos de ancianos, casa de día para adultos mayores y casa de cuna, estancias para adultos mayores, estancias para personas neurodivergentes y/o diversidad funcional, estancia para personas con problemas visuales, auditivos y enfermedades crónicas.',
      'Asistencia Animal': 'Veterinarias, estéticas caninas (salones de corte), dispensarios veterinarios, farmacias veterinarias, tiendas de animales y accesorios para animales, clínicas veterinarias sin hospitalización ni albergue, hospitales veterinarios, centros antirrábicos y de cuarentena para animales, estancias para animales y albergues para animales, centros de adiestramiento canino sin albergue.',
      'Recreación y Deportes': 'Club campestre y club de golf, pistas de equitación, club hípico y caballerizas, escuelas de equitación, equinoterapia, adiestramiento animal, plazas de toros, lienzos charros e instalaciones para jaripeos, canchas deportivas, albercas, escuelas de natación, balnearios, centros deportivos, pistas de patinaje, práctica de golf y squash, parques públicos y sus instalaciones deportivas y recreativas, campo de gotcha y campos de tiro, campo de práctica de golf, salas de gimnasia, gimnasio, acondicionamiento físico, danza y actividades físicas, salones de yoga, tai chi y meditación; boliche, billar y juegos de mesa sin venta y/o consumo de bebidas alcohólicas; juegos electrónicos, máquinas de videojuegos, entretenimiento (juegos de habilidades y/o destreza, no de azar); plazas públicas y explanadas.',
      'Administración': 'Oficinas de instituciones de asistencia; oficinas y despachos de servicios profesionales, de consultoría, notariales, jurídicos, aduanales, financieros, contables, auditoría; agencias matrimoniales, de viajes, noticias, publicidad, relaciones públicas, cobranzas, colocación y administración de personal; oficinas de gobierno en general, de organismos gremiales y organizaciones civiles, políticas, culturales, deportivas, recreativas y religiosas; cajeros automáticos.',
      'Almacenamiento y Abasto': 'Bodegas de acopio de productos no perecederos (con o sin oficinas), mercado o tianguis.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía; agencia de correos, telégrafos y teléfonos; estación de radio o TV sin auditorio.',
      'Transporte': 'Servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos, encierro y mantenimiento de vehículos, pensiones de automóviles (corralón) y patio de maniobras, estaciones de transporte intermodal.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, central de emergencias y estación de ambulancias.',
      'Microindustria': 'Producción artesanal y microindustrial de alimentos (tortillerías, panadería, repostería y pastelería); imprenta; talleres de herrería, maderería, cancelería, vidriería, ebanistería, talabartería, tapicería, tornos (reparación), suajados, carpintería, soldadura y artículos de aluminio; confección de prendas de vestir, calzado y bolsas (sastrería, casas de moda); elaboración de piezas de joyería y orfebrería y labrado.',
      'Industria en General': 'Edición e impresión de periódicos, revistas y libros; corrección de estilo y composición tipográfica; encuadernación; producción de fotograbados, clichés, placas tipográficas, placas de offset y litografía; sellos metálicos y de goma; materiales para fotocomposición a nivel microindustrial o artesanal; fotolito; producción y manufactura de juguetes, instrumentos musicales, artículos y aparatos deportivos y otras manufacturas metálicas.',
      'Instalaciones Religiosas': 'Templos y lugares para el culto, seminarios y conventos.',
      'Mortuorio': 'Cementerios, crematorios, agencias de inhumación con crematorio, mausoleos y criptas, velatorios y agencias funerarias.',
      'Agropecuario': 'Bodegas y empacadoras para el almacenamiento de productos agropecuarios, viveros e invernaderos para producción de plantas, vegetales, pastos y árboles frutales; huertas, viñedos con o sin servicio de restaurante y/o área de degustación; huertos, hortalizas, granjas, recolección y venta de productos y actividades turísticas.',
    },
  },
  'H-MAt': {
    'H — Habitacional': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Recreación y Deportes': 'Club campestre y club de golf, parques públicos y sus instalaciones deportivas y recreativas, plazas públicas y explanadas.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público.',
    },
  },
  'H-At': {
    'H — Habitacional': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Recreación y Deportes': 'Club campestre y club de golf, parques públicos y sus instalaciones deportivas y recreativas, plazas públicas y explanadas.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público.',
    },
  },
  'H-MdI': {
    'H — Habitacional': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Recreación y Deportes': 'Club campestre y club de golf, parques públicos y sus instalaciones deportivas y recreativas, plazas públicas y explanadas.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público.',
    },
  },
  'H-Md': {
    'H — Habitacional': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Recreación y Deportes': 'Club campestre y club de golf, parques públicos y sus instalaciones deportivas y recreativas, plazas públicas y explanadas.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público.',
    },
  },
  'H-Bj': {
    'H — Habitacional': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Recreación y Deportes': 'Club campestre y club de golf, parques públicos y sus instalaciones deportivas y recreativas, plazas públicas y explanadas.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público.',
    },
  },
  'H-Mn': {
    'H — Habitacional': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Recreación y Deportes': 'Club campestre y club de golf, parques públicos y sus instalaciones deportivas y recreativas, plazas públicas y explanadas.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público.',
    },
  },
  'H-As': {
    'H — Habitacional': {
      'Vivienda': 'Habitacional unifamiliar, habitacional plurifamiliar.',
      'Recreación y Deportes': 'Club campestre y club de golf, parques públicos y sus instalaciones deportivas y recreativas, plazas públicas y explanadas.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público.',
    },
  },
  'IL': {
    'IL — Industria Ligera': {
      'Educación': 'Centros procesadores de información y centros de información.',
      'Comercio': 'Tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), compraventa de material de desperdicios no industriales susceptibles de reciclaje (únicamente separación), instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial; supermercados de venta y distribución con o sin venta de bebidas alcohólicas a través de medios digitales.',
      'Servicios': 'Servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, servicio de recolección y depósito de residuos, taller de reparación de electrodomésticos y electrónicos.',
      'Alimentos Preparados': 'Venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra; taller de reparación de maquinaria para la construcción.',
      'Vehículos': 'Venta, renta y distribución de vehículos, motocicletas y maquinaria ligera; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios sin taller de reparación; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios con taller de reparación; venta de refacciones y accesorios para la industria y el comercio; deshuesadero, yonke y/o venta y compra de piezas automotrices de colisión; renta y venta de maquinaria y vehículos pesados (grúas, trascabos, plantas de soldar, plantas de luz, bombas industriales y motobombas); taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados (debiendo incluir la zona de taller, reparaciones y maniobras al interior del predio); autolavado, estética automotriz; centros de carga de vehículos eléctricos; estaciones de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Recreación y Deportes': 'Canchas deportivas, albercas, escuelas de natación, balnearios, centros deportivos, pistas de patinaje, práctica de golf y squash, parques públicos y sus instalaciones deportivas y recreativas, plazas públicas y explanadas.',
      'Administración': 'Cajeros automáticos, mini bodega de almacenamiento de artículos no perecederos con oficina.',
      'Almacenamiento y Abasto': 'Bodegas de acopio de productos no perecederos (con o sin oficinas), bodegas de acopio de productos perecederos y frigoríficos (con o sin oficinas).',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía.',
      'Transporte': 'Terminales de carga y descarga con o sin oficinas, servicio de báscula, servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos, encierro y mantenimiento de vehículos, pensiones de automóviles (corralón) y patio de maniobras, helipuertos, estaciones de transporte intermodal.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, central de emergencias y estación de ambulancias.',
      'Infraestructura': 'Generadores de energía eléctrica limpia (eólica, fotovoltaica, hidráulica), plantas de tratamiento de basura y planta de fertilizantes orgánicos.',
      'Microindustria': 'Producción artesanal y microindustrial de alimentos (tortillerías, panadería, repostería y pastelería); imprenta; talleres de herrería, maderería, cancelería, vidriería, ebanistería, talabartería, tapicería, tornos (reparación), suajados, carpintería, soldadura y artículos de aluminio; confección de prendas de vestir, calzado y bolsas (sastrería, casas de moda); elaboración de piezas de joyería y orfebrería y labrado.',
      'Industria en General': 'Centro de reciclaje y acopio de materiales de desperdicio; edición e impresión de periódicos, revistas y libros; corrección de estilo y composición tipográfica; encuadernación; producción de fotograbados, clichés, placas tipográficas, placas de offset y litografía; sellos metálicos y de goma; materiales para fotocomposición a nivel microindustrial o artesanal; fotolito; producción de artículos de hule y plástico por extrusión e inyección (moldeo y soplado); producción y manufactura de juguetes, instrumentos musicales, artículos y aparatos deportivos y otras manufacturas metálicas; producción de artículos de higiene, cosméticos y artículos para el hogar; producción y distribución de bienes audiovisuales; inyección de plástico; producción industrial de alimentos; producción industrial de bebidas y tabacos; producción de prendas de vestir y artículos textiles a partir de telas, cuero y piel; hilado y tejido de fibras naturales duras y blandas; curtidurías y tenerías; producción de laminados y artículos de madera para bienes inmuebles, muebles y artículos de madera; producción de papel y de artículos de papel, cartón y cartoncillo; producción de farmacéuticos y medicamentos; producción de artículos cerámicos no estructurales; fabricación de lubricantes, aditivos y similares; producción de artículos de vidrio (artículos domésticos y ornamentales); productos de artículos a base de minerales no metálicos; producción de estructuras metálicas, tanques y calderas; producción de muebles metálicos, enseres domésticos e instrumentos profesionales, técnicos y de precisión; fabricación y ensamble de equipos, aparatos, accesorios y componentes eléctricos, electrónicos, de informática, automotriz, industriales, del sector aeronáutico, mecánico, de oficina y médicos; producción y ensamble de piezas para aviones, automóviles, camiones, tractocamiones, remolques, motocicletas, bicicletas y vehículos en general.',
      'Equipamiento': 'Depósitos de gas u otro tipo de combustible, venta de gasolina, diésel, biodiésel y gas L.P., gas natural y mixtos para vehículos con o sin servicios anexos.',
      'Agropecuario': 'Bodegas y empacadoras para el almacenamiento de productos agropecuarios.',
    },
  },
  'IM': {
    'IM — Industria Mediana': {
      'Educación': 'Centros y laboratorios de investigación, centros procesadores de información y centros de información.',
      'Comercio': 'Tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), compraventa de material de desperdicios no industriales susceptibles de reciclaje (únicamente separación), instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial; supermercados de venta y distribución con o sin venta de bebidas alcohólicas a través de medios digitales.',
      'Servicios': 'Servicios de mensajería y paquetería, servicios de mudanzas, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, servicio de recolección y depósito de residuos, taller de reparación de electrodomésticos y electrónicos.',
      'Alimentos Preparados': 'Venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra; taller de reparación de maquinaria para la construcción.',
      'Vehículos': 'Venta, renta y distribución de vehículos, motocicletas y maquinaria ligera; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios sin taller de reparación; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios con taller de reparación; venta de refacciones y accesorios para la industria y el comercio; deshuesadero, yonke y/o venta y compra de piezas automotrices de colisión; renta y venta de maquinaria y vehículos pesados; taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados; autolavado, estética automotriz; centros de carga de vehículos eléctricos; estaciones de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Recreación y Deportes': 'Parques públicos y sus instalaciones deportivas y recreativas, plazas públicas y explanadas.',
      'Administración': 'Cajeros automáticos, mini bodega de almacenamiento de artículos no perecederos con oficina.',
      'Almacenamiento y Abasto': 'Bodegas de acopio de productos no perecederos (con o sin oficinas), bodegas de acopio de productos perecederos y frigoríficos (con o sin oficinas), acopio y almacenaje de materiales y/o residuos peligrosos, silos y tolvas.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía.',
      'Transporte': 'Terminales de carga y descarga con o sin oficinas, servicio de báscula, servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos, encierro y mantenimiento de vehículos, pensiones de automóviles (corralón) y patio de maniobras, helipuertos, estaciones de transporte intermodal.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, central de emergencias y estación de ambulancias.',
      'Infraestructura': 'Generadores de energía eléctrica limpia (eólica, fotovoltaica, hidráulica), plantas de tratamiento de basura y planta de fertilizantes orgánicos.',
      'Industria en General': 'Centro de reciclaje y acopio de materiales de desperdicio; edición e impresión de periódicos, revistas y libros; corrección de estilo y composición tipográfica; encuadernación; producción de fotograbados, clichés, placas tipográficas, placas de offset y litografía; sellos metálicos y de goma; fotolito; producción de artículos de hule y plástico por extrusión e inyección; producción y manufactura de juguetes, instrumentos musicales, artículos y aparatos deportivos y otras manufacturas metálicas; producción de artículos de higiene, cosméticos y artículos para el hogar; producción y distribución de bienes audiovisuales; inyección de plástico; producción industrial de alimentos; producción industrial de bebidas y tabacos; producción de prendas de vestir y artículos textiles; hilado y tejido de fibras naturales; curtidurías y tenerías; producción de laminados y artículos de madera; producción de papel y de artículos de papel, cartón y cartoncillo; producción de farmacéuticos y medicamentos; producción de artículos cerámicos no estructurales; fabricación de lubricantes, aditivos y similares; producción de artículos de vidrio; producción de estructuras metálicas, tanques y calderas; producción de muebles metálicos, enseres domésticos e instrumentos profesionales, técnicos y de precisión; fabricación y ensamble de equipos, aparatos y componentes eléctricos, electrónicos, de informática, automotriz, industriales, del sector aeronáutico, mecánico, de oficina y médicos; tratamiento y reciclaje de materiales y residuos peligrosos incluyendo transformación y confinamiento; producción y ensamble de piezas para aviones, automóviles, camiones, tractocamiones, remolques, motocicletas, bicicletas y vehículos en general; banco de materiales.',
      'Equipamiento': 'Depósitos de gas u otro tipo de combustible, venta de gasolina, diésel, biodiésel y gas L.P., gas natural y mixtos para vehículos con o sin servicios anexos.',
      'Agropecuario': 'Bodegas y empacadoras para el almacenamiento de productos agropecuarios.',
    },
  },
  'IP': {
    'IP — Industria Pesada': {
      'Educación': 'Centros y laboratorios de investigación, centros procesadores de información y centros de información.',
      'Comercio': 'Tiendas de conveniencia (con o sin venta de bebidas alcohólicas en envase cerrado), compraventa de material de desperdicios no industriales susceptibles de reciclaje (únicamente separación), instalaciones provisionales para venta de productos y/o venta y consumo de alimentos sin venta de bebidas alcohólicas (estanquillos, foodtrucks, contenedores) — en ningún caso se permitirá la producción o manufactura microindustrial o industrial; supermercados de venta y distribución con o sin venta de bebidas alcohólicas a través de medios digitales.',
      'Servicios': 'Servicios de mensajería y paquetería, servicios de fumigación, control de plagas, desinfección y sanitización, mantenimiento de jardines, servicio de recolección y depósito de residuos, taller de reparación de electrodomésticos y electrónicos.',
      'Alimentos Preparados': 'Venta de alimentos preparados, jugos y licuados, cocinas económicas, tortería y antojería sin venta de bebidas alcohólicas; loncherías, fondas, cafeterías, taquerías o restaurantes sin venta de bebidas alcohólicas, únicamente música ambiental.',
      'Materiales de Construcción': 'Venta de materiales para la construcción con o sin ferretería, venta de materiales eléctricos e iluminación, decoración de interiores y sanitarios, salas de exhibición de pisos y azulejos; venta de madera, chapas, herrajes, herrería, vidrio, cancelería, materiales pétreos, pisos y azulejos, cocinas, resinas y aditivos; alquileres de cimbra; taller de reparación de maquinaria para la construcción.',
      'Vehículos': 'Venta, renta y distribución de vehículos, motocicletas y maquinaria ligera; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios sin taller de reparación; venta de refacciones, lubricantes, aditivos y similares, llantas y accesorios con taller de reparación; venta de refacciones y accesorios para la industria y el comercio; deshuesadero, yonke y/o venta y compra de piezas automotrices de colisión; renta y venta de maquinaria y vehículos pesados; taller automotriz de reparación, lavado, lubricado, pulido, encerado, alineación y balanceo de vehículos; vulcanizadoras; autolavados; autolavado, estética automotriz; centros de carga de vehículos eléctricos; estaciones de carga de vehículos eléctricos; centro de verificación vehicular.',
      'Recreación y Deportes': 'Parques públicos y sus instalaciones deportivas y recreativas, plazas públicas y explanadas.',
      'Administración': 'Cajeros automáticos, mini bodega de almacenamiento de artículos no perecederos con oficina.',
      'Almacenamiento y Abasto': 'Bodegas de acopio de productos no perecederos (con o sin oficinas), bodegas de acopio de productos perecederos y frigoríficos (con o sin oficinas), acopio y almacenaje de materiales y/o residuos peligrosos, silos y tolvas.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía.',
      'Transporte': 'Terminales de carga y descarga con o sin oficinas, servicio de báscula, servicio de alquiler de grúas, estaciones de taxis, estacionamientos privados o públicos, encierro y mantenimiento de vehículos, pensiones de automóviles (corralón) y patio de maniobras, helipuertos, estaciones de transporte intermodal.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, central de emergencias y estación de ambulancias.',
      'Infraestructura': 'Generadores de energía eléctrica limpia (eólica, fotovoltaica, hidráulica), plantas de tratamiento de basura y planta de fertilizantes orgánicos.',
      'Industria en General': 'Centro de reciclaje y acopio de materiales de desperdicio; edición e impresión de periódicos, revistas y libros; producción de artículos de hule y plástico por extrusión e inyección; producción y manufactura de juguetes, instrumentos musicales, artículos y aparatos deportivos y otras manufacturas metálicas; producción de artículos de higiene, cosméticos y artículos para el hogar; producción y distribución de bienes audiovisuales; inyección de plástico; producción industrial de alimentos; producción industrial de bebidas y tabacos; producción de prendas de vestir y artículos textiles; hilado y tejido de fibras naturales; curtidurías y tenerías; producción de laminados y artículos de madera; producción de papel y de artículos de papel, cartón y cartoncillo; producción de farmacéuticos y medicamentos; producción de artículos cerámicos no estructurales; fabricación de lubricantes, aditivos y similares; producción de artículos de vidrio; producción de estructuras metálicas, tanques y calderas; producción de muebles metálicos, enseres domésticos e instrumentos profesionales, técnicos y de precisión; fabricación y ensamble de equipos, aparatos y componentes eléctricos, electrónicos, de informática, automotriz, industriales, del sector aeronáutico, mecánico, de oficina y médicos; tratamiento y reciclaje de materiales y residuos peligrosos incluyendo transformación y confinamiento; producción y ensamble de piezas para aviones, automóviles, camiones, tractocamiones, remolques, motocicletas, bicicletas y vehículos en general; cementeras, tabiqueras, ladrilleras, bloqueras, concreteras y actividades extractivas; banco de materiales.',
      'Equipamiento': 'Depósitos de gas u otro tipo de combustible, venta de gasolina, diésel, biodiésel y gas L.P., gas natural y mixtos para vehículos con o sin servicios anexos.',
      'Agropecuario': 'Bodegas y empacadoras para el almacenamiento de productos agropecuarios.',
    },
  },
  'E': {
    'E — Equipamiento': {
      'Educación': 'Centros de desarrollo infantil, centros de educación neurodivergente y/o diversidad funcional, guarderías, jardines de niños, preescolar, estancia infantil, escuelas primarias, secundarias, técnicas y telesecundarias, preparatorias, vocacionales, bachilleratos técnicos, escuelas de capacitación, educación semi-presencial y academias, politécnicos, sistemas tecnológicos, universidades, escuelas normales, centros de estudios de postgrado y semi presencial, centros y laboratorios de investigación, oficinas con servicios de educación virtual o a distancia, jardines botánicos, observatorios, zoológicos y acuarios, galerías de arte, centros de exposiciones temporales, museos y planetarios, centros procesadores de información y centros de información, bibliotecas, hemerotecas y ludotecas.',
      'Salud': 'Consultorios para odontólogos, oftalmólogos, quiroprácticos, nutriólogos, psicólogos y médicos en general; consultorios de atención de adicciones, planificación familiar, terapia ocupacional y del habla y laboratorios de análisis clínicos; medicina alternativa, centros de rehabilitación de alcohólicos y adicciones, clínicas para el tratamiento en adicciones y/o trastornos de salud mental, centro de acuaterapia, centros de salud, clínicas de emergencia y clínicas generales, clínicas ambulatorias, clínicas de cuidado corporal, centros de tomas de muestra para análisis clínicos con o sin laboratorio y centro médico, hospital general, de urgencias, de especialidades, hospital psiquiátrico, centros de hemodiálisis, tratamiento de quimioterapia y radioterapia, centro de tratamiento de enfermedades crónicas.',
      'Comercio': 'Venta o renta de ropa y calzado, mercerías y boneterías, artículos domésticos y de limpieza, libros o revistas, artículos fotográficos y de copiado, productos homeopáticos, artesanías, cuadros y marcos, artículos religiosos, venta de muebles, mueblerías, venta de artículos musicales e instrumentos musicales, artículos para fiestas, papelerías y fotocopias, juguetería, útiles escolares, de oficina y de dibujo, venta de artículos impresos, lotería y pronósticos deportivos, deportes, equipos para excursionismo, artículos de plástico y desechables, joyerías y relojerías, paneles solares y sus complementos, pinturas y tlapalería, tapicerías, cortinas, malla sombras, regalos, florería, ferreterías, venta de carbón, farmacias, boticas, medicina alternativa y/o tradicional, perfumerías y cosméticos, instrumental médico, concentradores de oxígeno, venta de tanques de oxígeno medicinal e industria, frutas y legumbres, venta de pan y pasteles, misceláneas sin venta de bebidas alcohólicas, carnicerías, pollerías y pescaderías, rosticerías y venta de tamales, lecherías, cremerías, embutidos y salchichonerías, huevo al menudeo, paleterías, neverías y dulcerías, cocina económica (solo para llevar), venta de agua a granel purificada por medios automatizados, venta de granos, semillas, forrajes, chiles y molinos de nixtamal, depósito de venta de bebidas no alcohólicas, viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles.',
      'Servicios': 'Sanitarios públicos, regaderas, sauna y salas de vapor, servicios de mensajería y paquetería, servicio de recolección y depósito de residuos.',
      'Entretenimiento': 'Auditorios, teatros, cines, salas de concierto, cinetecas, autocinemas, centros de entretenimiento tecnológicos, circos, arenas para eventos culturales y/o artísticos, espacios de entretenimiento de videojuegos y/o realidad virtual, centros culturales, casa de cultura, centros de convenciones, centros comunitarios.',
      'Vehículos': 'Centros de carga de vehículos eléctricos, estaciones de carga de vehículos eléctricos.',
      'Asistencia': 'Instalaciones de asistencia, centros de integración, asociaciones de protección, orfanatos, asilos de ancianos, casa de día para adultos mayores y casa de cuna, estancias para adultos mayores, estancias para personas neurodivergentes y/o diversidad funcional, estancia para personas con problemas visuales, auditivos y enfermedades crónicas.',
      'Asistencia Animal': 'Veterinarias, estéticas caninas (salones de corte), dispensarios veterinarios, farmacias veterinarias, tiendas de animales y accesorios para animales, clínicas veterinarias sin hospitalización ni albergue, hospitales veterinarios, centros antirrábicos y de cuarentena para animales, estancias para animales y albergues para animales, centros de adiestramiento canino sin albergue, cementerios y crematorios para animales.',
      'Recreación y Deportes': 'Pistas de equitación, club hípico y caballerizas, escuelas de equitación, equinoterapia, adiestramiento animal, parque de diversiones o atracciones, instalaciones para espectáculos deportivos (arenas, estadios, hipódromos, autódromos, galgódromos, plazas de toros, lienzos charros e instalaciones para jaripeos), canchas deportivas, albercas, escuelas de natación, balnearios, centros deportivos, pistas de patinaje, práctica de golf y squash, parques públicos y sus instalaciones deportivas y recreativas, campo de gotcha y campos de tiro, campo de práctica de golf, parque temático, pista de kartismo y go karts, muros de escalada y salón de trampolines, salón de entretenimiento y destreza de actividades físicas, salas de gimnasia, gimnasio, acondicionamiento físico, danza y actividades físicas, salones de yoga, tai chi y meditación; entretenimiento (juegos de habilidades y/o destreza, no de azar); plazas públicas y explanadas.',
      'Administración': 'Oficinas de instituciones de asistencia; oficinas de gobierno en general, de organismos gremiales y organizaciones civiles, políticas, culturales, deportivas, recreativas y religiosas; oficinas gubernamentales, diplomáticas y consulares; cajeros automáticos.',
      'Almacenamiento y Abasto': 'Central o mercado de abastos, mercado o tianguis, rastros y obradores, silos y tolvas.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos; mástiles sobre edificaciones para telefonía celular o radiofonía; agencia de correos, telégrafos y teléfonos; centrales telefónicas y/o de telecomunicación con o sin servicio al público; estación de radio o TV sin auditorio; estación de radio o TV con auditorio; estudios cinematográficos, audiovisuales, musicales, digitales y de grabación.',
      'Transporte': 'Terminales de autotransporte urbano en cualquier modalidad, estación ferroviaria, terminales de carga y descarga con o sin oficinas, servicio de báscula, estacionamientos privados o públicos, encierro y mantenimiento de vehículos, pensiones de automóviles (corralón) y patio de maniobras, helipuertos, estaciones de transporte intermodal.',
      'Seguridad y Defensa': 'Instalaciones para el ejército y la fuerza aérea, garitas, casetas de vigilancia y módulos de seguridad para el servicio público, centrales y estaciones de policía y encierro de vehículos oficiales, estaciones y centrales de bomberos, tribunales y juzgados, centros de detención, reclusorios preventivos para sentenciados o reformatorios, central de emergencias y estación de ambulancias.',
      'Infraestructura': 'Incineradores de basura, generadores de energía eléctrica limpia (eólica, fotovoltaica, hidráulica), rellenos sanitarios, plantas de tratamiento de basura y planta de fertilizantes orgánicos, tanques o depósitos de almacenamiento de agua, estaciones o subestaciones eléctricas, cuerpos de agua, vasos reguladores, pozos, bordos, diques, presas y represas, estaciones de bombeo y cárcamos, estaciones de transferencia de basura, plantas de tratamiento y separación para basura, plantas de tratamiento de aguas no aptas para el consumo humano, planta potabilizadora de agua.',
      'Industria en General': 'Centro de reciclaje y acopio de materiales de desperdicio.',
      'Mortuorio': 'Cementerios, crematorios, agencias de inhumación con crematorio, mausoleos y criptas, velatorios y agencias funerarias.',
      'Equipamiento': 'Terminales aéreas (con servicios complementarios), terminales de carga (con servicios anexos), terminales y estaciones de autobuses foráneos (con servicios anexos), estación de ferrocarril (con servicios anexos).',
      'Agropecuario': 'Bodegas y empacadoras para el almacenamiento de productos agropecuarios, viveros e invernaderos para producción de plantas, vegetales, pastos y árboles frutales; huertas, viñedos con o sin servicio de restaurante y/o área de degustación.',
    },
  },
  'EVA': {
    'EVA — Espacios Verdes y Abiertos': {
      'Educación': 'Jardines botánicos, observatorios, zoológicos y acuarios, galerías de arte, centros de exposiciones temporales, museos y planetarios.',
      'Comercio': 'Viveros para venta de plantas de ornato, viveros con o sin venta de plantas y/o árboles.',
      'Entretenimiento': 'Teatros al aire libre y ferias.',
      'Recreación y Deportes': 'Club campestre y club de golf, parque de diversiones o atracciones, parques públicos y sus instalaciones deportivas y recreativas, campo de gotcha y campos de tiro, campo de práctica de golf, pista de kartismo y go karts, muros de escalada y salón de trampolines, salón de entretenimiento y destreza de actividades físicas, salones de yoga, tai chi y meditación; plazas públicas y explanadas.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos.',
      'Seguridad y Defensa': 'Garitas, casetas de vigilancia y módulos de seguridad para el servicio público.',
      'Infraestructura': 'Cuerpos de agua, vasos reguladores, pozos.',
      'Agropecuario': 'Viveros e invernaderos para producción de plantas, vegetales, pastos y árboles frutales; huertas, viñedos con o sin servicio de restaurante y/o área de degustación.',
    },
  },
  'CA': {
    'CA — Conservación Agropecuaria': {
      'Educación': 'Jardines botánicos.',
      'Recreación y Deportes': 'Pistas de equitación, club hípico y caballerizas, escuelas de equitación, equinoterapia, adiestramiento animal, campo de gotcha y campos de tiro, campo de práctica de golf.',
      'Almacenamiento y Abasto': 'Silos y tolvas.',
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos.',
      'Infraestructura': 'Generadores de energía eléctrica limpia (eólica, fotovoltaica, hidráulica), cuerpos de agua, vasos reguladores, pozos, bordos, diques.',
      'Agropecuario': 'Cultivo de granos, hortalizas, flores y cultivos mixtos; viveros e invernaderos para producción de plantas, vegetales, pastos y árboles frutales; huertas, viñedos con o sin servicio de restaurante y/o área de degustación; huertos, hortalizas, granjas, recolección y venta de productos y actividades turísticas; potreros, criaderos y granjas; estanques e instalaciones para el cultivo piscícola.',
      'Ambiental': 'Unidades de manejo de vida silvestre, senderos, senderos interpretativos y andadores, reforestaciones, vivienda rústica (una vivienda por cada 10,000 m²), cabaña forestal (una cabaña por cada 50,000 m²).',
    },
  },
  'PE': {
    'PE — Protección Ecológica': {
      'Comunicaciones': 'Antenas, mástiles y torres para telefonía celular o radiofonía; transmisores y repetidores de señales de internet y transmisión de datos.',
      'Infraestructura': 'Cuerpos de agua, vasos reguladores, pozos, bordos, diques.',
      'Ambiental': 'Unidades de manejo de vida silvestre, senderos, senderos interpretativos y andadores, reforestaciones, cabaña forestal (una cabaña por cada 50,000 m²).',
    },
  },
  'SR': {
    'SR — Salvaguarda y Riesgo': {
      'Infraestructura': 'Cuerpos de agua, vasos reguladores, pozos.',
      'Ambiental': 'Senderos, senderos interpretativos y andadores.',
    },
  },
  'PCCA': {
    'PCCA — Protección a Cauces y Cuerpos de Agua': {
      'Recreación y Deportes': 'Embarcadero y espacios para actividades acuáticas.',
      'Infraestructura': 'Cuerpos de agua, vasos reguladores, pozos, bordos, diques, presas y represas.',
      'Agropecuario': 'Estanques e instalaciones para el cultivo piscícola.',
    },
  },
};
// Construye el HTML del acordeón de compatibilidad para un uso de suelo dado
function buildCompatHtml(uso) {
  const grupos = COMPAT_USOS[uso];
  if (!grupos) return '';
  let html = '';
  let idx = 0;
  for (const [grupo, categorias] of Object.entries(grupos)) {
    html += `<div style="margin:.35em 0;font-size:.76em;font-weight:700;color:#1a365d;padding:.2em 0 .1em;border-bottom:1px solid #e2e8f0;">${grupo}</div>`;
    for (const [cat, texto] of Object.entries(categorias)) {
      const id = 'compat-' + idx++;
      html += `
        <div class="compat-section" style="margin:.18em 0;">
          <div class="compat-cat-hdr" onclick="toggleCompat('${id}',this)">
            <span>${cat}</span><span class="compat-arrow">&#9658;</span>
          </div>
          <div class="compat-cat-body" id="${id}">${texto}</div>
        </div>`;
    }
  }
  return html;
}

function toggleCompat(id, hdr) {
  const body = document.getElementById(id);
  if (!body) return;
  const open = body.classList.toggle('open');
  hdr.classList.toggle('open', open);
}

function inyectarCompatBtn(uso) {
  const cont = document.getElementById('panel-info');
  if (!cont || !uso || !COMPAT_USOS[uso]) return;
  if (cont.querySelector('.compat-btn')) return;
  const wrapper = document.createElement('div');
  wrapper.className = 'compat-wrapper';
  wrapper.innerHTML = `
    <button class="compat-btn" onclick="toggleCompatPanel(this)">
      &#127968; Compatibilidad de Usos de Suelo &#9660;
    </button>
    <div class="compat-panel" style="display:none;padding:.2em .55em .5em;">
      ${buildCompatHtml(uso)}
    </div>`;
  cont.appendChild(wrapper);
}

function toggleCompatPanel(btn) {
  const panel = btn.nextElementSibling;
  if (!panel) return;
  const open = panel.style.display === 'none';
  panel.style.display = open ? 'block' : 'none';
  btn.innerHTML = open
    ? '&#127968; Compatibilidad de Usos de Suelo &#9650;'
    : '&#127968; Compatibilidad de Usos de Suelo &#9660;';
}

// ── COMPATIBILIDAD DE USOS DE SUELO — ZONIFICACIÓN ZMBT ─────────────
// Fuente: Tabla de Usos Permitidos ZMBT 2023 (documento oficial).
const COMPAT_USOS_ZMBT = {
  'MA 4+2R': {
    'Mixto Central': {
      'VIVIENDA': 'HABITACIONAL UNIFAMILIAR, HABITACIONAL PLURIFAMILIAR.',
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL, ESCUELAS PRIMARIAS, SECUNDARIAS, TÉCNICAS Y TELESECUNDARIAS, PREPARATORIAS, VOCACIONALES, BACHILERATO TÉCNICOS, ESCUELAS DE CAPACITACIÓN, EDUCACIÓN TÉCNICOS, ESCUELAS DE CAPACITACIÓN, EDUCACIÓN SEMI-PRESENCIAL Y ACADEMIAS, POLITÉCNICOS, SISTEMAS TECNOLÓGICOS, UNIVERSIDADES, ESCUELAS NORMALES, CENTROS DE ESTUDIO DE POSTGRADO, CENTROS Y LABORATORIOS DE INVESTIGACIÓN, OFICINAS CON SERVICIOS DE EDUCACIÓN VIRTUAL O A DISTANCIA, JARDINES BOTÁNICOS, PLANETARIOS, OBSERVATORIOS Y ACUARIOS, GALERÍAS DE ARTE, CENTROS DE EXPOSICIONES TEMPORALES Y MUSEOS, ARCHIVOS, CENTROS PROCESADORES DE INFORMACIÓN Y CENTROS DE INFORMACIÓN, BIBLIOTECAS Y HEMEROTECAS, LUDOTECAS.',
      'SALUD': 'CONSULTORIOS PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL CONSULTORIOS DE ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA; ALCOHÓLICOS ANÓNIMOS Y NEURÓTICOS ANÓNIMOS; Y LABORATORIOS DE ANÁLISIS CLÍNICOS, UN MÁXIMO DE DOS CONSULTORIOS ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL; ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA, ANEXOS, CENTROS DE REHABILITACIÓN DE ALCOHÓLICOS Y DROGADICTOS, CENTRO DE ACUATERAPIA, CENTROS DE SALUD URBANO Y CLINICA DE MEDICINA FAMILIAR, CLÍNICAS DE EMERGENCIA Y CLÍNICAS GENERALES, HOSPITAL GENERAL, DE URGENCIAS, DE ESPECIALIDADES, CENTRO DE TRATAMIENTO DE ENFERMEDADES CRÓNICAS, TALES COMO CENTROS DE HEMODIÁLISIS TRATAMIENTO DE QUMIOTERAPIA Y RADIOTERAPIA, ETC., UN MÁXIMO DE DOS CONSULTORIOS CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA EL TRATAMIENTO DE ENFERMEDADES CRÓNICAS, TALES COMO CENTROS DE HEMODIÁLISIS TRATAMIENTO DE QUIMIOTERAPIA Y RADIOTERAPIA, ETC..',
      'COMERCIO': 'VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS, CARTOLERÍA Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, ARTÍCULOS FOTOGRÁFICOS Y DE COPIADO, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES CON O SIN VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS CON O SIN VENTA DE CERVEZA EN ENVASE CERADO, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN Y PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, ROSTICERÍAS Y TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERIAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, DEPORTES, EQUIPOS PARA EXCURSIONISMO, ARTÍCULOS DE PLÁSTICO Y DESECHABLES, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL, ARTÍCULOS EN GENERAL (SIN SERVICIO), UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES SIN VENTA DE BEBIDAS ALCOHÓLICAS, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS SIN VENTA DE BEBIDAS ALCOHÓLICAS, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN O PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERÍAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE AGUA PURIFICADA POR MEDIOS AUTOMATIZADOS, ARTÍCULOS EN GENERAL DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL., VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, VINATERÍAS Y TIENDAS DE ARTÍCULOS SEXUALES PARA ADULTOS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, VINATERÍAS Y TIENDAS DE ARTÍCULOS SEXUALES PARA ADULTOS, VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, COMPRAVENTA DE MATERIAL DE DESPERDICIOS NO INDUSTRIALES SUSCEPTIBLES DE RECICLAJE (ÚNICAMENTE SEPARACIÓN), INSTALACIONES FIJAS Y PROVISIONALES PARA VENTA DE PRODUCTOS EN GENERAL, Y/O VENTA Y CONSUMO DE ALIMENTOS SIN VENTA DE BEBIDAS ALCOHÓLICAS. (ESTANQUILOS, FODTRUCKS, CONTENEDORES, ETC). EN NINGÚN CASO SE PERMITIRÁ LA PRODUCIÓN O MANUFACTURA MICROINDUSTRIAL O INDUSTRIAL, TIENDAS DE CONVENIENCIA, TIENDAS DE AUTO SERVICIO Y SUPERMERCADOS, PLAZAS COMERCIALES, CENTROS COMERCIALES Y TIENDAS DEPARTAMENTALES.',
      'SERVICIOS Y ALIMENTOS PREPARADOS': 'SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, CENTRO DE ATENCIÓN CORPORAL, SPA, SAUNA Y MASAJES, SANITARIOS PÚBLICOS, REGADERAS, SAUNA Y VAPOR PÚBLICO, SERVICIOS DE MENSAJERÍA Y PAQUETERÍA HASTA 160 M2 DE TERENO, SERVICIOS DE MUDANZAS, MENSAJERÍA Y PAQUETERÍA, CAFÉ INTERNET, FUENTES DE SODAS Y ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA, SIN VENTA DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA CAFÉ INTERNET, FUENTES DE SODAS, VENTA DE ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA SIN VENTA DE BEBIDAS ALCOHÓLICAS, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS, SIN O CON MÚSICA AMBIENTAL, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; CON VENTA DE BEBIDAS ALCOHÓLICAS, CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; CON VENTA DE BEBIDAS ALCOHÓLICAS, SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN MÚSICA, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS, TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS.',
      'ALOJAMIENTO': 'HOTELES, ALBERGUES, HOSTALES Y CASAS DE HUÉSPEDES.',
      'ENTRETENIMIENTO': 'AUDITORIOS, TEATROS, CINES, SALAS DE CONCIERTO O CINETECAS, CENTROS CULTURALES, TEATROS AL AIRE LIBRE Y FERIAS, CANTINAS, BARES, CERVECERÍAS, PULQUERÍAS, MEZCALERÍAS, VIDEO BARES Y PEÑAS; SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, CENTROS NOCTURNOS Y DISCOTECAS CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081- SEMARNAT-1994, SALONES PARA FIESTAS INFANTILES, CLUBES SOCIALES, SALONES PARA BANQUETES, DE FIESTAS Y DE BAILE, SALONES DE USOS MÚLTIPLES CON O SIN VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, CENTROS COMUNITARIOS.',
      'MATERIALES DE CONSTRUCIÓN': 'VENTA DE MATERIALES PARA LA CONSTRUCIÓN, ELÉCTRICOS Y SANITARIOS, SALAS DE EXHIBICIÓN DE PISOS Y AZULEJOS; VENTA DE MADERA, VENTA DE HERERÍA, VENTA DE VIDRIO, VENTA DE CANCELERÍA; Y ALQUILER DE CIMBRA.',
      'VEHÍCULOS': 'VENTA, RENTA Y DISTRIBUCIÓN DE VEHÍCULOS, MOTOCICLETAS O MAQUINARIA LIGERA, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA VENTA DE REFACIONES LUBRICANTES, ADITIVOS, Y SIMILARES, LANTAS Y ACESORIOS PARA VEHÍCULOS, MOTOCICLETAS Y BICICLETAS; SIN TALER DE REPARACIÓN, VENTA DE REFACIONES, LUBRICANTES, ADITIVOS Y SIMILARES, LANTAS Y ACESORIOS PARA VEHÍCULOS Y MOTOCICLETAS; SIN TALER DE REPARACIÓN, VENTA DE REFACIONES, LUBRICANTES, ADITIVOS Y SIMILARES, LANTAS, Y ACESORIOS PARA VEHÍCULOS Y MOTOCICLETAS CON TALER DE REPARACIÓN, VENTA DE REFACIONES, LANTAS Y ACESORIOS PARA BICICLETAS; CON O SIN TALER DE REPARACIÓN, VENTA DE REFACIONES Y ACESORIOS PARA INDUSTRIA Y EL COMERCIO, RENTA Y VENTA DE MAQUINARIA Y VEHÍCULOS PESADOS (GRÚAS, TRASCABOS, PLANTAS DE SOLDAR, PLANTAS DE LUZ, BOMBAS INDUSTRIALES Y MOTOBOMBAS, ETC), TALER AUTOMOTRIZ DE REPARACIÓN, LAVADO, LUBRICADO, PULIDO, ENCERADO, ALINEACIÓN Y BALANCEO DE VEHÍCULOS, VULCANIZADORAS, AUTOLAVADOS, DEBIENDO INCLUIR LA ZONA DE TALER, REPARACIONES Y MANIOBRAS AL INTERIOR DEL PREDIO.',
      'ASISTENCIA SOCIAL': 'INSTALACIONES DE ASISTENCIA, CENTROS DE INTEGRACIÓN, ASOCIACIONES DE PROTECIÓN, ORFANATOS, ASILOS DE ANCIANOS, CASA DE DÍA PARA ADULTOS MAYORES Y CASA DE CUNA.',
      'ASISTENCIA ANIMAL': 'VETERINARIAS, ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIAS, TIENDAS DE ANIMALES Y ACESORIOS PARA ANIMALES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIOS, FARMACIAS VETERINARIAS, TIENDAS DE ACESORIOS PARA ANIMALES, CLÍNICAS VETERINARIAS SIN HOSPITALIZACIÓN NI ALBERGUE, HOSPITALES VETERINARIOS, CENTROS DE ADIESTRAMIENTO CANINO SIN ALBERGUE.',
      'RECREACIÓN Y DEPORTES': 'CANCHAS DEPORTIVAS, ALBERCAS, CENTROS DEPORTIVOS, PISTAS DE PATINAJE, PRÁCTICA DE GOLF, SQUASH Y GOTCHA, PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, SALAS DE GIMNASIA, GIMNASIO, ADIESTRAMIENTO FÍSICO, DANZA, YOGA Y ACTIVIDADES FÍSICAS, BOLICHE, BILAR Y JUEGOS DE MESA, SIN VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, BOLICHE, BILAR Y JUEGOS DE MESA, CON VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, JUEGOS ELECTRÓNICOS, MÁQUINAS DE VIDEO JUEGOS, ENTRETENIMIENTO Y JUEGOS ELECTROMECÁNICOS (JUEGOS DE HABILIDADES Y/O DESTREZA, NO DE AZAR), UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA JUEGOS ELECTRÓNICOS, MÁQUINAS DE VIDEO JUEGOS, ENTRETENIMIENTO Y JUEGOS ELECTROMECÁNICOS (JUEGOS DE HABILIDADES Y/O DESTREZA, NO DE AZAR), PLAZAS PÚBLICAS Y EXPLANADAS.',
      'ADMINISTRACIÓN': 'OFICINAS DE INSTITUCIONES DE ASISTENCIA, OFICINAS Y DESPACHOS DE SERVICIOS PROFESIONALES, DE CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, CONTABLES, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS, COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA OFICINA O CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, DE CONTABILIDAD, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS , COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, OFICINAS DE GOBIERNO EN GENERAL, DE ORGANISMOS GREMIALES Y ORGANIZACIONES CIVILES, POLÍTICAS, CULTURALES, DEPORTIVAS, RECREATIVAS Y RELIGIOSAS, REPRESENTACIONES OFICIALES, DIPLOMÁTICAS Y CONSULARES, ESTATALES O GUBERNAMENTALES, SUCURSALES BANCARIAS, CAJEROS AUTOMÁTICOS, CASA DE EMPEÑO, CASA DE CAMBIO Y CASA DE BOLSA.',
      'ALMACENAMIENTO Y ABASTO': 'MERCADOS O TIANGUIS.',
      'COMUNICACIONES': 'ANTENAS, MÁSTILES Y TORES PARA TELEFONÍA CELULAR O RADIOFONÍA; TRANSMISORES Y REPETIDORES DE SEÑALES DE INTERNET Y TRANSMISIÓN DE DATOS, MÁSTILES SOBRE EDIFICACIONES PARA TELEFONÍA CELULAR O RADIOFONÍA; TRANSMISORES Y REPETIDORES DE SEÑALES DE INTERNET Y TRANSMISIÓN DE DATOS, AGENCIA DE COREOS, TELÉGRAFOS Y TELÉFONOS, CENTRALES TELEFÓNICAS Y O DE TELECOMUNICACIÓN CON O SIN SERVICIO AL PÚBLICO, ESTACIÓN DE RADIO O TV SIN AUDITORIO, ESTACIÓN DE RADIO O TV CON AUDITORIO, ESTUDIOS CINEMATOGRÁFICOS.',
      'TRANSPORTE': 'SERVICIO DE ALQUILER DE GRÚAS, ESTACIONES DE TAXIS, ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS, HELIPUERTOS, ESTACIONES DE TRANSPORTE INTERMODAL.',
      'SEGURIDAD Y DEFENSA': 'GARITAS, CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO, CENTRALES Y ESTACIONES DE POLICÍA Y ENCIERO DE VEHÍCULOS OFICIALES, ESTACIONES Y CENTRALES DE BOMBEROS, TRIBUNALES Y JUZGADOS, PUESTOS DE SOCORO O CENTRAL DE AMBULANCIAS.',
      'MICROINDUSTRIA': 'MICROINDUSTRIA, PRODUCIÓN ARTESANAL Y MICROINDUSTRIAL DE ALIMENTOS (TORTILERÍA, MOLINO DE CAFÉ MOLINO DE NIXTAMAL, PANADERÍAS, PASTELERÍAS, ETC.); TALERES DE HERERÍA, MADERERÍA, CANCELERÍA, VIDRIERÍA, EBANISTERÍA, TALABARTERÍA, TAPICERÍA, TORNOS, SUAJADOS, INYECIÓN DE PLÁSTICO, CARPINTERÍA, Y ARTÍCULOS DE ALUMINIO; CONFECIÓN DE PRENDAS DE VESTIR, CALZADO Y BOLSAS (SASTRERÍA, COSTURERÍA, CASAS DE MODA); ELABORACIÓN DE PIEZAS DE JOYERÍA Y ORFEBRERÍA; JUGUETES DE DIVERSOS TIPOS E INSTRUMENTOS MUSICALES, Y LABRADO, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA PRODUCIÓN ARTESANAL Y MICROINDUSTRIAL: DE ALIMENTOS (TORTILERÍAS, PANADERÍAS, PASTELERÍAS ETC.); TALERES MENORES DE HERERÍA, MADERERÍA, CANCELERÍA, VIDRIERÍA, EBANISTERÍA, TALABARTERÍA, TAPICERÍA, TORNOS, SUAJADOS, INYECIÓN DE PLÁSTICO, CARPINTERÍA, Y VESTIR, CALZADO Y BOLSAS (SASTRERÍA, COSTURERÍA, CASAS DE MODA); ELABORACIÓN DE PIEZAS DE JOYERÍA Y ORFEBRERÍA; JUGUETES DE DIVERSOS TIPOS E INSTRUMENTOS MUSICALES, Y LABRADO, PRODUCIÓN DE ARTÍCULOS DE PAPEL, CARTÓN O CARTONCILO; PRODUCIÓN DE ARTÍCULOS DE VIDRIO Y CERÁMICOS NO ESTRUCTURALES; PRODUCIÓN DE VELAS Y JABONES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PRODUCIÓN DE ARTÍCULOS DE PAPEL, CARTÓN O CARTONCILO; PRODUCIÓN DE ARTÍCULOS DE VIDRIO Y CERÁMICOS NO ESTRUCTURALES; PRODUCIÓN DE VELAS Y JABONES.',
      'INDUSTRIA EN GENERAL': 'CENTRO DE RECICLAJE Y ACOPIO DE MATERIALES DE DESPERDICIO, EDICIÓN E IMPRESIÓN DE PERIÓDICOS, REVISTAS, LIBROS, CORECIÓN DE ESTILO Y COMPOSICIÓN TIPOGRÁFICA, ENCUADERNACIÓN, PRODUCIÓN DE FOTOGRABADOS, CLICHÉS, PLACAS TIPOGRÁFICAS, PLACAS DE OFSET Y LITOGRAFÍA, SELOS METÁLICOS Y DE GOMA, MATERIALES PARA FOTOCOMPOSICIÓN A NIVEL MICRO INDUSTRIAL O ARTESANAL, FOTOLITO, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, EDICIÓN E IMPRESIÓN DE PERIÓDICOS, REVISTAS, LIBROS, CORECIÓN DE ESTILO Y COMPOSICIÓN TIPOGRÁFICA, ENCUADERNACIÓN, PRODUCIÓN DE FOTOGRABADOS, CLICHÉS, PLACAS TIPOGRÁFICAS, PLACAS DE OFSET Y LITOGRAFÍA, SELOS METÁLICOS Y DE GOMA, MATERIALES PARA FOTOCOMPOSICIÓN A NIVEL MICRO INDUSTRIAL O ARTESANAL, FOTOLITO.',
      'INSTALACIONES RELIGIOSAS': 'TEMPLOS Y LUGARES PARA EL CULTO, SEMINARIOS Y CONVENTOS.',
      'MORTUORIO': 'VELATORIOS Y AGENCIAS FUNERARIAS.',
      'EQUIPAMIENTO': 'PUNTO DE CARGA ELÉCTRICA PARA VEHÍCULOS.',
      'AGROPECUARIO': 'VIVEROS E INVERNADEROS PARA PRODUCIÓN DE PLANTAS, VEGETALES, PASTOS Y ÁRBOLES FRUTALES; HUERTAS Y VIÑEDOS.',
    },
  },
  'MB 4': {
    'Mixto Primario': {
      'VIVIENDA': 'HABITACIONAL UNIFAMILIAR, HABITACIONAL PLURIFAMILIAR.',
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL, ESCUELAS PRIMARIAS, SECUNDARIAS, TÉCNICAS Y TELESECUNDARIAS, PREPARATORIAS, VOCACIONALES, BACHILERATO TÉCNICOS, ESCUELAS DE CAPACITACIÓN, EDUCACIÓN TÉCNICOS, ESCUELAS DE CAPACITACIÓN, EDUCACIÓN SEMI-PRESENCIAL Y ACADEMIAS, POLITÉCNICOS, SISTEMAS TECNOLÓGICOS, UNIVERSIDADES, ESCUELAS NORMALES, CENTROS DE ESTUDIO DE POSTGRADO, CENTROS Y LABORATORIOS DE INVESTIGACIÓN, OFICINAS CON SERVICIOS DE EDUCACIÓN VIRTUAL O A DISTANCIA, JARDINES BOTÁNICOS, PLANETARIOS, OBSERVATORIOS Y ACUARIOS, GALERÍAS DE ARTE, CENTROS DE EXPOSICIONES TEMPORALES Y MUSEOS, ARCHIVOS, CENTROS PROCESADORES DE INFORMACIÓN Y CENTROS DE INFORMACIÓN, BIBLIOTECAS Y HEMEROTECAS, LUDOTECAS.',
      'SALUD': 'CONSULTORIOS PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL CONSULTORIOS DE ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA; ALCOHÓLICOS ANÓNIMOS Y NEURÓTICOS ANÓNIMOS; Y LABORATORIOS DE ANÁLISIS CLÍNICOS, UN MÁXIMO DE DOS CONSULTORIOS ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL; ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA, ANEXOS, CENTROS DE REHABILITACIÓN DE ALCOHÓLICOS Y DROGADICTOS, CENTRO DE ACUATERAPIA, CENTROS DE SALUD URBANO Y CLINICA DE MEDICINA FAMILIAR, CLÍNICAS DE EMERGENCIA Y CLÍNICAS GENERALES, HOSPITAL GENERAL, DE URGENCIAS, DE ESPECIALIDADES, CENTRO DE TRATAMIENTO DE ENFERMEDADES CRÓNICAS, TALES COMO CENTROS DE HEMODIÁLISIS TRATAMIENTO DE QUMIOTERAPIA Y RADIOTERAPIA, ETC., UN MÁXIMO DE DOS CONSULTORIOS CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA EL TRATAMIENTO DE ENFERMEDADES CRÓNICAS, TALES COMO CENTROS DE HEMODIÁLISIS TRATAMIENTO DE QUIMIOTERAPIA Y RADIOTERAPIA, ETC..',
      'COMERCIO': 'VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS, CARTOLERÍA Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, ARTÍCULOS FOTOGRÁFICOS Y DE COPIADO, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES CON O SIN VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS CON O SIN VENTA DE CERVEZA EN ENVASE CERADO, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN Y PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, ROSTICERÍAS Y TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERIAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, DEPORTES, EQUIPOS PARA EXCURSIONISMO, ARTÍCULOS DE PLÁSTICO Y DESECHABLES, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL, ARTÍCULOS EN GENERAL (SIN SERVICIO), UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES SIN VENTA DE BEBIDAS ALCOHÓLICAS, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS SIN VENTA DE BEBIDAS ALCOHÓLICAS, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN O PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERÍAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE AGUA PURIFICADA POR MEDIOS AUTOMATIZADOS, ARTÍCULOS EN GENERAL DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL., VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, VINATERÍAS Y TIENDAS DE ARTÍCULOS SEXUALES PARA ADULTOS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, VINATERÍAS Y TIENDAS DE ARTÍCULOS SEXUALES PARA ADULTOS, VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, COMPRAVENTA DE MATERIAL DE DESPERDICIOS NO INDUSTRIALES SUSCEPTIBLES DE RECICLAJE (ÚNICAMENTE SEPARACIÓN), INSTALACIONES FIJAS Y PROVISIONALES PARA VENTA DE PRODUCTOS EN GENERAL, Y/O VENTA Y CONSUMO DE ALIMENTOS SIN VENTA DE BEBIDAS ALCOHÓLICAS. (ESTANQUILOS, FODTRUCKS, CONTENEDORES, ETC). EN NINGÚN CASO SE PERMITIRÁ LA PRODUCIÓN O MANUFACTURA MICROINDUSTRIAL O INDUSTRIAL, TIENDAS DE CONVENIENCIA, TIENDAS DE AUTO SERVICIO Y SUPERMERCADOS, PLAZAS COMERCIALES, CENTROS COMERCIALES Y TIENDAS DEPARTAMENTALES.',
      'SERVICIOS Y ALIMENTOS PREPARADOS': 'SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, CENTRO DE ATENCIÓN CORPORAL, SPA, SAUNA Y MASAJES, SANITARIOS PÚBLICOS, REGADERAS, SAUNA Y VAPOR PÚBLICO, SERVICIOS DE MENSAJERÍA Y PAQUETERÍA HASTA 160 M2 DE TERENO, SERVICIOS DE MUDANZAS, MENSAJERÍA Y PAQUETERÍA, CAFÉ INTERNET, FUENTES DE SODAS Y ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA, SIN VENTA DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA CAFÉ INTERNET, FUENTES DE SODAS, VENTA DE ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA SIN VENTA DE BEBIDAS ALCOHÓLICAS, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS, SIN O CON MÚSICA AMBIENTAL, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; CON VENTA DE BEBIDAS ALCOHÓLICAS, CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; CON VENTA DE BEBIDAS ALCOHÓLICAS, SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN MÚSICA, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS, TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS.',
      'ALOJAMIENTO': 'HOTELES, ALBERGUES, HOSTALES Y CASAS DE HUÉSPEDES.',
      'ENTRETENIMIENTO': 'AUDITORIOS, TEATROS, CINES, SALAS DE CONCIERTO O CINETECAS, CENTROS CULTURALES, TEATROS AL AIRE LIBRE Y FERIAS, CANTINAS, BARES, CERVECERÍAS, PULQUERÍAS, MEZCALERÍAS, VIDEO BARES Y PEÑAS; SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, CENTROS NOCTURNOS Y DISCOTECAS CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081- SEMARNAT-1994, SALONES PARA FIESTAS INFANTILES, CLUBES SOCIALES, SALONES PARA BANQUETES, DE FIESTAS Y DE BAILE, SALONES DE USOS MÚLTIPLES CON O SIN VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, CENTROS COMUNITARIOS.',
      'MATERIALES DE CONSTRUCIÓN': 'VENTA DE MATERIALES PARA LA CONSTRUCIÓN, ELÉCTRICOS Y SANITARIOS, SALAS DE EXHIBICIÓN DE PISOS Y AZULEJOS; VENTA DE MADERA, VENTA DE HERERÍA, VENTA DE VIDRIO, VENTA DE CANCELERÍA; Y ALQUILER DE CIMBRA.',
      'VEHÍCULOS': 'VENTA, RENTA Y DISTRIBUCIÓN DE VEHÍCULOS, MOTOCICLETAS O MAQUINARIA LIGERA, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA VENTA DE REFACIONES LUBRICANTES, ADITIVOS, Y SIMILARES, LANTAS Y ACESORIOS PARA VEHÍCULOS, MOTOCICLETAS Y BICICLETAS; SIN TALER DE REPARACIÓN, VENTA DE REFACIONES, LUBRICANTES, ADITIVOS Y SIMILARES, LANTAS Y ACESORIOS PARA VEHÍCULOS Y MOTOCICLETAS; SIN TALER DE REPARACIÓN, VENTA DE REFACIONES, LUBRICANTES, ADITIVOS Y SIMILARES, LANTAS, Y ACESORIOS PARA VEHÍCULOS Y MOTOCICLETAS CON TALER DE REPARACIÓN, VENTA DE REFACIONES, LANTAS Y ACESORIOS PARA BICICLETAS; CON O SIN TALER DE REPARACIÓN, VENTA DE REFACIONES Y ACESORIOS PARA INDUSTRIA Y EL COMERCIO, TALER AUTOMOTRIZ DE REPARACIÓN, LAVADO, LUBRICADO, PULIDO, ENCERADO, ALINEACIÓN Y BALANCEO DE VEHÍCULOS, VULCANIZADORAS, AUTOLAVADOS, DEBIENDO INCLUIR LA ZONA DE TALER, REPARACIONES Y MANIOBRAS AL INTERIOR DEL PREDIO.',
      'ASISTENCIA SOCIAL': 'INSTALACIONES DE ASISTENCIA, CENTROS DE INTEGRACIÓN, ASOCIACIONES DE PROTECIÓN, ORFANATOS, ASILOS DE ANCIANOS, CASA DE DÍA PARA ADULTOS MAYORES Y CASA DE CUNA.',
      'ASISTENCIA ANIMAL': 'VETERINARIAS, ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIAS, TIENDAS DE ANIMALES Y ACESORIOS PARA ANIMALES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIOS, FARMACIAS VETERINARIAS, TIENDAS DE ACESORIOS PARA ANIMALES, CLÍNICAS VETERINARIAS SIN HOSPITALIZACIÓN NI ALBERGUE, HOSPITALES VETERINARIOS, CENTROS DE ADIESTRAMIENTO CANINO SIN ALBERGUE.',
      'RECREACIÓN Y DEPORTES': 'CANCHAS DEPORTIVAS, ALBERCAS, CENTROS DEPORTIVOS, PISTAS DE PATINAJE, PRÁCTICA DE GOLF, SQUASH Y GOTCHA, PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, SALAS DE GIMNASIA, GIMNASIO, ADIESTRAMIENTO FÍSICO, DANZA, YOGA Y ACTIVIDADES FÍSICAS, BOLICHE, BILAR Y JUEGOS DE MESA, SIN VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, BOLICHE, BILAR Y JUEGOS DE MESA, CON VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, JUEGOS ELECTRÓNICOS, MÁQUINAS DE VIDEO JUEGOS, ENTRETENIMIENTO Y JUEGOS ELECTROMECÁNICOS (JUEGOS DE HABILIDADES Y/O DESTREZA, NO DE AZAR), UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA JUEGOS ELECTRÓNICOS, MÁQUINAS DE VIDEO JUEGOS, ENTRETENIMIENTO Y JUEGOS ELECTROMECÁNICOS (JUEGOS DE HABILIDADES Y/O DESTREZA, NO DE AZAR), PLAZAS PÚBLICAS Y EXPLANADAS.',
      'ADMINISTRACIÓN': 'OFICINAS DE INSTITUCIONES DE ASISTENCIA, OFICINAS Y DESPACHOS DE SERVICIOS PROFESIONALES, DE CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, CONTABLES, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS, COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA OFICINA O CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, DE CONTABILIDAD, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS , COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, OFICINAS DE GOBIERNO EN GENERAL, DE ORGANISMOS GREMIALES Y ORGANIZACIONES CIVILES, POLÍTICAS, CULTURALES, DEPORTIVAS, RECREATIVAS Y RELIGIOSAS, REPRESENTACIONES OFICIALES, DIPLOMÁTICAS Y CONSULARES, ESTATALES O GUBERNAMENTALES, SUCURSALES BANCARIAS, CAJEROS AUTOMÁTICOS, CASA DE EMPEÑO, CASA DE CAMBIO Y CASA DE BOLSA.',
      'ALMACENAMIENTO Y ABASTO': 'MERCADOS O TIANGUIS.',
      'COMUNICACIONES': 'ANTENAS, MÁSTILES Y TORES PARA TELEFONÍA CELULAR O RADIOFONÍA; TRANSMISORES Y REPETIDORES DE SEÑALES DE INTERNET Y TRANSMISIÓN DE DATOS, MÁSTILES SOBRE EDIFICACIONES PARA TELEFONÍA CELULAR O RADIOFONÍA; TRANSMISORES Y REPETIDORES DE SEÑALES DE INTERNET Y TRANSMISIÓN DE DATOS, AGENCIA DE COREOS, TELÉGRAFOS Y TELÉFONOS, CENTRALES TELEFÓNICAS Y O DE TELECOMUNICACIÓN CON O SIN SERVICIO AL PÚBLICO, ESTACIÓN DE RADIO O TV SIN AUDITORIO, ESTACIÓN DE RADIO O TV CON AUDITORIO, ESTUDIOS CINEMATOGRÁFICOS.',
      'TRANSPORTE': 'SERVICIO DE ALQUILER DE GRÚAS, ESTACIONES DE TAXIS, ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS, ESTACIONES DE TRANSPORTE INTERMODAL.',
      'SEGURIDAD Y DEFENSA': 'GARITAS, CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO, CENTRALES Y ESTACIONES DE POLICÍA Y ENCIERO DE VEHÍCULOS OFICIALES, ESTACIONES Y CENTRALES DE BOMBEROS, TRIBUNALES Y JUZGADOS, PUESTOS DE SOCORO O CENTRAL DE AMBULANCIAS.',
      'MICROINDUSTRIA': 'MICROINDUSTRIA, PRODUCIÓN ARTESANAL Y MICROINDUSTRIAL DE ALIMENTOS (TORTILERÍA, MOLINO DE CAFÉ MOLINO DE NIXTAMAL, PANADERÍAS, PASTELERÍAS, ETC.); TALERES DE HERERÍA, MADERERÍA, CANCELERÍA, VIDRIERÍA, EBANISTERÍA, TALABARTERÍA, TAPICERÍA, TORNOS, SUAJADOS, INYECIÓN DE PLÁSTICO, CARPINTERÍA, Y ARTÍCULOS DE ALUMINIO; CONFECIÓN DE PRENDAS DE VESTIR, CALZADO Y BOLSAS (SASTRERÍA, COSTURERÍA, CASAS DE MODA); ELABORACIÓN DE PIEZAS DE JOYERÍA Y ORFEBRERÍA; JUGUETES DE DIVERSOS TIPOS E INSTRUMENTOS MUSICALES, Y LABRADO, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA PRODUCIÓN ARTESANAL Y MICROINDUSTRIAL: DE ALIMENTOS (TORTILERÍAS, PANADERÍAS, PASTELERÍAS ETC.); TALERES MENORES DE HERERÍA, MADERERÍA, CANCELERÍA, VIDRIERÍA, EBANISTERÍA, TALABARTERÍA, TAPICERÍA, TORNOS, SUAJADOS, INYECIÓN DE PLÁSTICO, CARPINTERÍA, Y VESTIR, CALZADO Y BOLSAS (SASTRERÍA, COSTURERÍA, CASAS DE MODA); ELABORACIÓN DE PIEZAS DE JOYERÍA Y ORFEBRERÍA; JUGUETES DE DIVERSOS TIPOS E INSTRUMENTOS MUSICALES, Y LABRADO, PRODUCIÓN DE ARTÍCULOS DE PAPEL, CARTÓN O CARTONCILO; PRODUCIÓN DE ARTÍCULOS DE VIDRIO Y CERÁMICOS NO ESTRUCTURALES; PRODUCIÓN DE VELAS Y JABONES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PRODUCIÓN DE ARTÍCULOS DE PAPEL, CARTÓN O CARTONCILO; PRODUCIÓN DE ARTÍCULOS DE VIDRIO Y CERÁMICOS NO ESTRUCTURALES; PRODUCIÓN DE VELAS Y JABONES.',
      'INDUSTRIA EN GENERAL': 'CENTRO DE RECICLAJE Y ACOPIO DE MATERIALES DE DESPERDICIO, EDICIÓN E IMPRESIÓN DE PERIÓDICOS, REVISTAS, LIBROS, CORECIÓN DE ESTILO Y COMPOSICIÓN TIPOGRÁFICA, ENCUADERNACIÓN, PRODUCIÓN DE FOTOGRABADOS, CLICHÉS, PLACAS TIPOGRÁFICAS, PLACAS DE OFSET Y LITOGRAFÍA, SELOS METÁLICOS Y DE GOMA, MATERIALES PARA FOTOCOMPOSICIÓN A NIVEL MICRO INDUSTRIAL O ARTESANAL, FOTOLITO, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, EDICIÓN E IMPRESIÓN DE PERIÓDICOS, REVISTAS, LIBROS, CORECIÓN DE ESTILO Y COMPOSICIÓN TIPOGRÁFICA, ENCUADERNACIÓN, PRODUCIÓN DE FOTOGRABADOS, CLICHÉS, PLACAS TIPOGRÁFICAS, PLACAS DE OFSET Y LITOGRAFÍA, SELOS METÁLICOS Y DE GOMA, MATERIALES PARA FOTOCOMPOSICIÓN A NIVEL MICRO INDUSTRIAL O ARTESANAL, FOTOLITO.',
      'INSTALACIONES RELIGIOSAS': 'TEMPLOS Y LUGARES PARA EL CULTO, SEMINARIOS Y CONVENTOS.',
      'MORTUORIO': 'VELATORIOS Y AGENCIAS FUNERARIAS.',
      'EQUIPAMIENTO': 'PUNTO DE CARGA ELÉCTRICA PARA VEHÍCULOS.',
      'AGROPECUARIO': 'VIVEROS E INVERNADEROS PARA PRODUCIÓN DE PLANTAS, VEGETALES, PASTOS Y ÁRBOLES FRUTALES; HUERTAS Y VIÑEDOS.',
    },
  },
  'MC 4': {
    'Mixto Secundario': {
      'VIVIENDA': 'HABITACIONAL UNIFAMILIAR, HABITACIONAL PLURIFAMILIAR.',
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL, ESCUELAS PRIMARIAS, SECUNDARIAS, TÉCNICAS Y TELESECUNDARIAS, PREPARATORIAS, VOCACIONALES, BACHILERATO TÉCNICOS, ESCUELAS DE CAPACITACIÓN, EDUCACIÓN TÉCNICOS, ESCUELAS DE CAPACITACIÓN, EDUCACIÓN SEMI-PRESENCIAL Y ACADEMIAS, OFICINAS CON SERVICIOS DE EDUCACIÓN VIRTUAL O A DISTANCIA, JARDINES BOTÁNICOS, PLANETARIOS, OBSERVATORIOS Y ACUARIOS, GALERÍAS DE ARTE, CENTROS DE EXPOSICIONES TEMPORALES Y MUSEOS, ARCHIVOS, CENTROS PROCESADORES DE INFORMACIÓN Y CENTROS DE INFORMACIÓN, BIBLIOTECAS Y HEMEROTECAS, LUDOTECAS.',
      'SALUD': 'CONSULTORIOS PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL CONSULTORIOS DE ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA; ALCOHÓLICOS ANÓNIMOS Y NEURÓTICOS ANÓNIMOS; Y LABORATORIOS DE ANÁLISIS CLÍNICOS, UN MÁXIMO DE DOS CONSULTORIOS ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL; ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA, ANEXOS, CENTROS DE REHABILITACIÓN DE ALCOHÓLICOS Y DROGADICTOS, CENTRO DE ACUATERAPIA, CENTROS DE SALUD URBANO Y CLINICA DE MEDICINA FAMILIAR, CLÍNICAS DE EMERGENCIA Y CLÍNICAS GENERALES, CENTRO DE TRATAMIENTO DE ENFERMEDADES CRÓNICAS, TALES COMO CENTROS DE HEMODIÁLISIS TRATAMIENTO DE QUMIOTERAPIA Y RADIOTERAPIA, ETC., UN MÁXIMO DE DOS CONSULTORIOS CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA EL TRATAMIENTO DE ENFERMEDADES CRÓNICAS, TALES COMO CENTROS DE HEMODIÁLISIS TRATAMIENTO DE QUIMIOTERAPIA Y RADIOTERAPIA, ETC..',
      'COMERCIO': 'VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS, CARTOLERÍA Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, ARTÍCULOS FOTOGRÁFICOS Y DE COPIADO, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES CON O SIN VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS CON O SIN VENTA DE CERVEZA EN ENVASE CERADO, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN Y PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, ROSTICERÍAS Y TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERIAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, DEPORTES, EQUIPOS PARA EXCURSIONISMO, ARTÍCULOS DE PLÁSTICO Y DESECHABLES, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL, ARTÍCULOS EN GENERAL (SIN SERVICIO), UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES SIN VENTA DE BEBIDAS ALCOHÓLICAS, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS SIN VENTA DE BEBIDAS ALCOHÓLICAS, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN O PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERÍAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE AGUA PURIFICADA POR MEDIOS AUTOMATIZADOS, ARTÍCULOS EN GENERAL DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL., VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, VINATERÍAS Y TIENDAS DE ARTÍCULOS SEXUALES PARA ADULTOS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, VINATERÍAS Y TIENDAS DE ARTÍCULOS SEXUALES PARA ADULTOS, VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, COMPRAVENTA DE MATERIAL DE DESPERDICIOS NO INDUSTRIALES SUSCEPTIBLES DE RECICLAJE (ÚNICAMENTE SEPARACIÓN), INSTALACIONES FIJAS Y PROVISIONALES PARA VENTA DE PRODUCTOS EN GENERAL, Y/O VENTA Y CONSUMO DE ALIMENTOS SIN VENTA DE BEBIDAS ALCOHÓLICAS. (ESTANQUILOS, FODTRUCKS, CONTENEDORES, ETC). EN NINGÚN CASO SE PERMITIRÁ LA PRODUCIÓN O MANUFACTURA MICROINDUSTRIAL O INDUSTRIAL, TIENDAS DE CONVENIENCIA, TIENDAS DE AUTO SERVICIO Y SUPERMERCADOS, PLAZAS COMERCIALES, CENTROS COMERCIALES Y TIENDAS DEPARTAMENTALES.',
      'SERVICIOS Y ALIMENTOS PREPARADOS': 'SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, CENTRO DE ATENCIÓN CORPORAL, SPA, SAUNA Y MASAJES, SANITARIOS PÚBLICOS, REGADERAS, SAUNA Y VAPOR PÚBLICO, SERVICIOS DE MENSAJERÍA Y PAQUETERÍA HASTA 160 M2 DE TERENO, SERVICIOS DE MUDANZAS, MENSAJERÍA Y PAQUETERÍA, CAFÉ INTERNET, FUENTES DE SODAS Y ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA, SIN VENTA DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA CAFÉ INTERNET, FUENTES DE SODAS, VENTA DE ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA SIN VENTA DE BEBIDAS ALCOHÓLICAS, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS, SIN O CON MÚSICA AMBIENTAL, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; CON VENTA DE BEBIDAS ALCOHÓLICAS, CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; CON VENTA DE BEBIDAS ALCOHÓLICAS, SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN MÚSICA, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS, TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS.',
      'ALOJAMIENTO': 'HOTELES, ALBERGUES, HOSTALES Y CASAS DE HUÉSPEDES.',
      'ENTRETENIMIENTO': 'AUDITORIOS, TEATROS, CINES, SALAS DE CONCIERTO O CINETECAS, CENTROS CULTURALES, TEATROS AL AIRE LIBRE Y FERIAS, CANTINAS, BARES, CERVECERÍAS, PULQUERÍAS, MEZCALERÍAS, VIDEO BARES Y PEÑAS; SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, SALONES PARA FIESTAS INFANTILES, CLUBES SOCIALES, SALONES PARA BANQUETES, DE FIESTAS Y DE BAILE, SALONES DE USOS MÚLTIPLES CON O SIN VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, CENTROS COMUNITARIOS.',
      'MATERIALES DE CONSTRUCIÓN': 'VENTA DE MATERIALES PARA LA CONSTRUCIÓN, ELÉCTRICOS Y SANITARIOS, SALAS DE EXHIBICIÓN DE PISOS Y AZULEJOS; VENTA DE MADERA, VENTA DE HERERÍA, VENTA DE VIDRIO, VENTA DE CANCELERÍA; Y ALQUILER DE CIMBRA.',
      'VEHÍCULOS': 'VENTA, RENTA Y DISTRIBUCIÓN DE VEHÍCULOS, MOTOCICLETAS O MAQUINARIA LIGERA, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA VENTA DE REFACIONES LUBRICANTES, ADITIVOS, Y SIMILARES, LANTAS Y ACESORIOS PARA VEHÍCULOS, MOTOCICLETAS Y BICICLETAS; SIN TALER DE REPARACIÓN, VENTA DE REFACIONES, LUBRICANTES, ADITIVOS Y SIMILARES, LANTAS Y ACESORIOS PARA VEHÍCULOS Y MOTOCICLETAS; SIN TALER DE REPARACIÓN, VENTA DE REFACIONES, LUBRICANTES, ADITIVOS Y SIMILARES, LANTAS, Y ACESORIOS PARA VEHÍCULOS Y MOTOCICLETAS CON TALER DE REPARACIÓN, VENTA DE REFACIONES, LANTAS Y ACESORIOS PARA BICICLETAS; CON O SIN TALER DE REPARACIÓN, VENTA DE REFACIONES Y ACESORIOS PARA INDUSTRIA Y EL COMERCIO.',
      'ASISTENCIA SOCIAL': 'INSTALACIONES DE ASISTENCIA, CENTROS DE INTEGRACIÓN, ASOCIACIONES DE PROTECIÓN, ORFANATOS, ASILOS DE ANCIANOS, CASA DE DÍA PARA ADULTOS MAYORES Y CASA DE CUNA.',
      'ASISTENCIA ANIMAL': 'VETERINARIAS, ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIAS, TIENDAS DE ANIMALES Y ACESORIOS PARA ANIMALES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIOS, FARMACIAS VETERINARIAS, TIENDAS DE ACESORIOS PARA ANIMALES, CLÍNICAS VETERINARIAS SIN HOSPITALIZACIÓN NI ALBERGUE, HOSPITALES VETERINARIOS, CENTROS DE ADIESTRAMIENTO CANINO SIN ALBERGUE.',
      'RECREACIÓN Y DEPORTES': 'CANCHAS DEPORTIVAS, ALBERCAS, CENTROS DEPORTIVOS, PISTAS DE PATINAJE, PRÁCTICA DE GOLF, SQUASH Y GOTCHA, PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, SALAS DE GIMNASIA, GIMNASIO, ADIESTRAMIENTO FÍSICO, DANZA, YOGA Y ACTIVIDADES FÍSICAS, BOLICHE, BILAR Y JUEGOS DE MESA, SIN VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, BOLICHE, BILAR Y JUEGOS DE MESA, CON VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, JUEGOS ELECTRÓNICOS, MÁQUINAS DE VIDEO JUEGOS, ENTRETENIMIENTO Y JUEGOS ELECTROMECÁNICOS (JUEGOS DE HABILIDADES Y/O DESTREZA, NO DE AZAR), UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA JUEGOS ELECTRÓNICOS, MÁQUINAS DE VIDEO JUEGOS, ENTRETENIMIENTO Y JUEGOS ELECTROMECÁNICOS (JUEGOS DE HABILIDADES Y/O DESTREZA, NO DE AZAR), PLAZAS PÚBLICAS Y EXPLANADAS.',
      'ADMINISTRACIÓN': 'OFICINAS DE INSTITUCIONES DE ASISTENCIA, OFICINAS Y DESPACHOS DE SERVICIOS PROFESIONALES, DE CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, CONTABLES, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS, COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA OFICINA O CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, DE CONTABILIDAD, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS , COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, OFICINAS DE GOBIERNO EN GENERAL, DE ORGANISMOS GREMIALES Y ORGANIZACIONES CIVILES, POLÍTICAS, CULTURALES, DEPORTIVAS, RECREATIVAS Y RELIGIOSAS, REPRESENTACIONES OFICIALES, DIPLOMÁTICAS Y CONSULARES, ESTATALES O GUBERNAMENTALES, SUCURSALES BANCARIAS, CAJEROS AUTOMÁTICOS, CASA DE EMPEÑO, CASA DE CAMBIO Y CASA DE BOLSA.',
      'ALMACENAMIENTO Y ABASTO': 'MERCADOS O TIANGUIS.',
      'COMUNICACIONES': 'MÁSTILES SOBRE EDIFICACIONES PARA TELEFONÍA CELULAR O RADIOFONÍA; TRANSMISORES Y REPETIDORES DE SEÑALES DE INTERNET Y TRANSMISIÓN DE DATOS, AGENCIA DE COREOS, TELÉGRAFOS Y TELÉFONOS, CENTRALES TELEFÓNICAS Y O DE TELECOMUNICACIÓN CON O SIN SERVICIO AL PÚBLICO, ESTACIÓN DE RADIO O TV SIN AUDITORIO, ESTACIÓN DE RADIO O TV CON AUDITORIO, ESTUDIOS CINEMATOGRÁFICOS.',
      'TRANSPORTE': 'SERVICIO DE ALQUILER DE GRÚAS, ESTACIONES DE TAXIS, ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS, ESTACIONES DE TRANSPORTE INTERMODAL.',
      'SEGURIDAD Y DEFENSA': 'GARITAS, CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO, CENTRALES Y ESTACIONES DE POLICÍA Y ENCIERO DE VEHÍCULOS OFICIALES, ESTACIONES Y CENTRALES DE BOMBEROS, TRIBUNALES Y JUZGADOS, PUESTOS DE SOCORO O CENTRAL DE AMBULANCIAS.',
      'MICROINDUSTRIA': 'MICROINDUSTRIA, PRODUCIÓN ARTESANAL Y MICROINDUSTRIAL DE ALIMENTOS (TORTILERÍA, MOLINO DE CAFÉ MOLINO DE NIXTAMAL, PANADERÍAS, PASTELERÍAS, ETC.); TALERES DE HERERÍA, MADERERÍA, CANCELERÍA, VIDRIERÍA, EBANISTERÍA, TALABARTERÍA, TAPICERÍA, TORNOS, SUAJADOS, INYECIÓN DE PLÁSTICO, CARPINTERÍA, Y ARTÍCULOS DE ALUMINIO; CONFECIÓN DE PRENDAS DE VESTIR, CALZADO Y BOLSAS (SASTRERÍA, COSTURERÍA, CASAS DE MODA); ELABORACIÓN DE PIEZAS DE JOYERÍA Y ORFEBRERÍA; JUGUETES DE DIVERSOS TIPOS E INSTRUMENTOS MUSICALES, Y LABRADO, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA PRODUCIÓN ARTESANAL Y MICROINDUSTRIAL: DE ALIMENTOS (TORTILERÍAS, PANADERÍAS, PASTELERÍAS ETC.); TALERES MENORES DE HERERÍA, MADERERÍA, CANCELERÍA, VIDRIERÍA, EBANISTERÍA, TALABARTERÍA, TAPICERÍA, TORNOS, SUAJADOS, INYECIÓN DE PLÁSTICO, CARPINTERÍA, Y VESTIR, CALZADO Y BOLSAS (SASTRERÍA, COSTURERÍA, CASAS DE MODA); ELABORACIÓN DE PIEZAS DE JOYERÍA Y ORFEBRERÍA; JUGUETES DE DIVERSOS TIPOS E INSTRUMENTOS MUSICALES, Y LABRADO, PRODUCIÓN DE ARTÍCULOS DE PAPEL, CARTÓN O CARTONCILO; PRODUCIÓN DE ARTÍCULOS DE VIDRIO Y CERÁMICOS NO ESTRUCTURALES; PRODUCIÓN DE VELAS Y JABONES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PRODUCIÓN DE ARTÍCULOS DE PAPEL, CARTÓN O CARTONCILO; PRODUCIÓN DE ARTÍCULOS DE VIDRIO Y CERÁMICOS NO ESTRUCTURALES; PRODUCIÓN DE VELAS Y JABONES.',
      'INDUSTRIA EN GENERAL': 'EDICIÓN E IMPRESIÓN DE PERIÓDICOS, REVISTAS, LIBROS, CORECIÓN DE ESTILO Y COMPOSICIÓN TIPOGRÁFICA, ENCUADERNACIÓN, PRODUCIÓN DE FOTOGRABADOS, CLICHÉS, PLACAS TIPOGRÁFICAS, PLACAS DE OFSET Y LITOGRAFÍA, SELOS METÁLICOS Y DE GOMA, MATERIALES PARA FOTOCOMPOSICIÓN A NIVEL MICRO INDUSTRIAL O ARTESANAL, FOTOLITO, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, EDICIÓN E IMPRESIÓN DE PERIÓDICOS, REVISTAS, LIBROS, CORECIÓN DE ESTILO Y COMPOSICIÓN TIPOGRÁFICA, ENCUADERNACIÓN, PRODUCIÓN DE FOTOGRABADOS, CLICHÉS, PLACAS TIPOGRÁFICAS, PLACAS DE OFSET Y LITOGRAFÍA, SELOS METÁLICOS Y DE GOMA, MATERIALES PARA FOTOCOMPOSICIÓN A NIVEL MICRO INDUSTRIAL O ARTESANAL, FOTOLITO.',
      'INSTALACIONES RELIGIOSAS': 'TEMPLOS Y LUGARES PARA EL CULTO, SEMINARIOS Y CONVENTOS.',
      'MORTUORIO': 'VELATORIOS Y AGENCIAS FUNERARIAS.',
      'EQUIPAMIENTO': 'PUNTO DE CARGA ELÉCTRICA PARA VEHÍCULOS.',
      'AGROPECUARIO': 'VIVEROS E INVERNADEROS PARA PRODUCIÓN DE PLANTAS, VEGETALES, PASTOS Y ÁRBOLES FRUTALES; HUERTAS Y VIÑEDOS.',
    },
  },
  'MZM 2': {
    'Mixto Zona de Monumentos': {
      'VIVIENDA': 'HABITACIONAL UNIFAMILIAR, HABITACIONAL PLURIFAMILIAR.',
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL, JARDINES BOTÁNICOS, GALERÍAS DE ARTE, CENTROS DE EXPOSICIONES TEMPORALES Y MUSEOS, BIBLIOTECAS Y HEMEROTECAS, LUDOTECAS.',
      'SALUD': 'CONSULTORIOS PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL CONSULTORIOS DE ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA; ALCOHÓLICOS ANÓNIMOS Y NEURÓTICOS ANÓNIMOS; Y LABORATORIOS DE ANÁLISIS CLÍNICOS, UN MÁXIMO DE DOS CONSULTORIOS ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL; ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA, CENTRO DE ACUATERAPIA, CENTROS DE SALUD URBANO Y CLINICA DE MEDICINA FAMILIAR, CLÍNICAS DE EMERGENCIA Y CLÍNICAS GENERALES, CENTRO DE TRATAMIENTO DE ENFERMEDADES CRÓNICAS, TALES COMO CENTROS DE HEMODIÁLISIS TRATAMIENTO DE QUMIOTERAPIA Y RADIOTERAPIA, ETC., UN MÁXIMO DE DOS CONSULTORIOS CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA EL TRATAMIENTO DE ENFERMEDADES CRÓNICAS, TALES COMO CENTROS DE HEMODIÁLISIS TRATAMIENTO DE QUIMIOTERAPIA Y RADIOTERAPIA, ETC..',
      'COMERCIO': 'VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS, CARTOLERÍA Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, ARTÍCULOS FOTOGRÁFICOS Y DE COPIADO, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES CON O SIN VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS CON O SIN VENTA DE CERVEZA EN ENVASE CERADO, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN Y PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, ROSTICERÍAS Y TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERIAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, DEPORTES, EQUIPOS PARA EXCURSIONISMO, ARTÍCULOS DE PLÁSTICO Y DESECHABLES, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL, ARTÍCULOS EN GENERAL (SIN SERVICIO), UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES SIN VENTA DE BEBIDAS ALCOHÓLICAS, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS SIN VENTA DE BEBIDAS ALCOHÓLICAS, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN O PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERÍAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE AGUA PURIFICADA POR MEDIOS AUTOMATIZADOS, ARTÍCULOS EN GENERAL DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL., UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, VINATERÍAS Y TIENDAS DE ARTÍCULOS SEXUALES PARA ADULTOS, VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, INSTALACIONES FIJAS Y PROVISIONALES PARA VENTA DE PRODUCTOS EN GENERAL, Y/O VENTA Y CONSUMO DE ALIMENTOS SIN VENTA DE BEBIDAS ALCOHÓLICAS. (ESTANQUILOS, FODTRUCKS, CONTENEDORES, ETC). EN NINGÚN CASO SE PERMITIRÁ LA PRODUCIÓN O MANUFACTURA MICROINDUSTRIAL O INDUSTRIAL, TIENDAS DE CONVENIENCIA.',
      'SERVICIOS Y ALIMENTOS PREPARADOS': 'SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, CENTRO DE ATENCIÓN CORPORAL, SPA, SAUNA Y MASAJES, SANITARIOS PÚBLICOS, REGADERAS, SAUNA Y VAPOR PÚBLICO, SERVICIOS DE MENSAJERÍA Y PAQUETERÍA HASTA 160 M2 DE TERENO, CAFÉ INTERNET, FUENTES DE SODAS Y ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA, SIN VENTA DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA CAFÉ INTERNET, FUENTES DE SODAS, VENTA DE ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA SIN VENTA DE BEBIDAS ALCOHÓLICAS, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS, SIN O CON MÚSICA AMBIENTAL, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; CON VENTA DE BEBIDAS ALCOHÓLICAS, CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; CON VENTA DE BEBIDAS ALCOHÓLICAS, SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN MÚSICA, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS, TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS.',
      'ALOJAMIENTO': 'HOTELES, ALBERGUES, HOSTALES Y CASAS DE HUÉSPEDES.',
      'ENTRETENIMIENTO': 'AUDITORIOS, TEATROS, CINES, SALAS DE CONCIERTO O CINETECAS, CENTROS CULTURALES, TEATROS AL AIRE LIBRE Y FERIAS, CANTINAS, BARES, CERVECERÍAS, PULQUERÍAS, MEZCALERÍAS, VIDEO BARES Y PEÑAS; SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, CLUBES SOCIALES, SALONES PARA BANQUETES, DE FIESTAS Y DE BAILE, SALONES DE USOS MÚLTIPLES CON O SIN VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, CENTROS COMUNITARIOS.',
      'VEHÍCULOS': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA VENTA DE REFACIONES LUBRICANTES, ADITIVOS, Y SIMILARES, LANTAS Y ACESORIOS PARA VEHÍCULOS, MOTOCICLETAS Y BICICLETAS; SIN TALER DE REPARACIÓN, VENTA DE REFACIONES, LANTAS Y ACESORIOS PARA BICICLETAS; CON O SIN TALER DE REPARACIÓN.',
      'ASISTENCIA SOCIAL': 'INSTALACIONES DE ASISTENCIA, CENTROS DE INTEGRACIÓN, ASOCIACIONES DE PROTECIÓN, ORFANATOS, ASILOS DE ANCIANOS, CASA DE DÍA PARA ADULTOS MAYORES Y CASA DE CUNA.',
      'ASISTENCIA ANIMAL': 'VETERINARIAS, ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIAS, TIENDAS DE ANIMALES Y ACESORIOS PARA ANIMALES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIOS, FARMACIAS VETERINARIAS, TIENDAS DE ACESORIOS PARA ANIMALES, CLÍNICAS VETERINARIAS SIN HOSPITALIZACIÓN NI ALBERGUE, CENTROS DE ADIESTRAMIENTO CANINO SIN ALBERGUE.',
      'RECREACIÓN Y DEPORTES': 'CANCHAS DEPORTIVAS, ALBERCAS, CENTROS DEPORTIVOS, PISTAS DE PATINAJE, PRÁCTICA DE GOLF, SQUASH Y GOTCHA, PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, SALAS DE GIMNASIA, GIMNASIO, ADIESTRAMIENTO FÍSICO, DANZA, YOGA Y ACTIVIDADES FÍSICAS, BOLICHE, BILAR Y JUEGOS DE MESA, SIN VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA JUEGOS ELECTRÓNICOS, MÁQUINAS DE VIDEO JUEGOS, ENTRETENIMIENTO Y JUEGOS ELECTROMECÁNICOS (JUEGOS DE HABILIDADES Y/O DESTREZA, NO DE AZAR), PLAZAS PÚBLICAS Y EXPLANADAS.',
      'ADMINISTRACIÓN': 'OFICINAS DE INSTITUCIONES DE ASISTENCIA, OFICINAS Y DESPACHOS DE SERVICIOS PROFESIONALES, DE CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, CONTABLES, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS, COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA OFICINA O CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, DE CONTABILIDAD, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS , COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, OFICINAS DE GOBIERNO EN GENERAL, DE ORGANISMOS GREMIALES Y ORGANIZACIONES CIVILES, POLÍTICAS, CULTURALES, DEPORTIVAS, RECREATIVAS Y RELIGIOSAS, REPRESENTACIONES OFICIALES, DIPLOMÁTICAS Y CONSULARES, ESTATALES O GUBERNAMENTALES, SUCURSALES BANCARIAS, CAJEROS AUTOMÁTICOS, CASA DE EMPEÑO, CASA DE CAMBIO Y CASA DE BOLSA.',
      'ALMACENAMIENTO Y ABASTO': 'MERCADOS O TIANGUIS.',
      'COMUNICACIONES': 'AGENCIA DE COREOS, TELÉGRAFOS Y TELÉFONOS, ESTACIÓN DE RADIO O TV SIN AUDITORIO, ESTACIÓN DE RADIO O TV CON AUDITORIO.',
      'TRANSPORTE': 'ESTACIONES DE TAXIS, ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS, ESTACIONES DE TRANSPORTE INTERMODAL.',
      'SEGURIDAD Y DEFENSA': 'GARITAS, CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO.',
      'MICROINDUSTRIA': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA PRODUCIÓN ARTESANAL Y MICROINDUSTRIAL: DE ALIMENTOS (TORTILERÍAS, PANADERÍAS, PASTELERÍAS ETC.); TALERES MENORES DE HERERÍA, MADERERÍA, CANCELERÍA, VIDRIERÍA, EBANISTERÍA, TALABARTERÍA, TAPICERÍA, TORNOS, SUAJADOS, INYECIÓN DE PLÁSTICO, CARPINTERÍA, Y VESTIR, CALZADO Y BOLSAS (SASTRERÍA, COSTURERÍA, CASAS DE MODA); ELABORACIÓN DE PIEZAS DE JOYERÍA Y ORFEBRERÍA; JUGUETES DE DIVERSOS TIPOS E INSTRUMENTOS MUSICALES, Y LABRADO, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PRODUCIÓN DE ARTÍCULOS DE PAPEL, CARTÓN O CARTONCILO; PRODUCIÓN DE ARTÍCULOS DE VIDRIO Y CERÁMICOS NO ESTRUCTURALES; PRODUCIÓN DE VELAS Y JABONES.',
      'INDUSTRIA EN GENERAL': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, EDICIÓN E IMPRESIÓN DE PERIÓDICOS, REVISTAS, LIBROS, CORECIÓN DE ESTILO Y COMPOSICIÓN TIPOGRÁFICA, ENCUADERNACIÓN, PRODUCIÓN DE FOTOGRABADOS, CLICHÉS, PLACAS TIPOGRÁFICAS, PLACAS DE OFSET Y LITOGRAFÍA, SELOS METÁLICOS Y DE GOMA, MATERIALES PARA FOTOCOMPOSICIÓN A NIVEL MICRO INDUSTRIAL O ARTESANAL, FOTOLITO.',
      'INSTALACIONES RELIGIOSAS': 'TEMPLOS Y LUGARES PARA EL CULTO, SEMINARIOS Y CONVENTOS.',
      'EQUIPAMIENTO': 'PUNTO DE CARGA ELÉCTRICA PARA VEHÍCULOS.',
      'AGROPECUARIO': 'VIVEROS E INVERNADEROS PARA PRODUCIÓN DE PLANTAS, VEGETALES, PASTOS Y ÁRBOLES FRUTALES; HUERTAS Y VIÑEDOS.',
    },
  },
  'HMA 4': {
    'Habitacional Mixto Densidad Alta': {
      'VIVIENDA': 'HABITACIONAL UNIFAMILIAR, HABITACIONAL PLURIFAMILIAR.',
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL, JARDINES BOTÁNICOS, GALERÍAS DE ARTE, CENTROS DE EXPOSICIONES TEMPORALES Y MUSEOS, BIBLIOTECAS Y HEMEROTECAS, LUDOTECAS.',
      'SALUD': 'UN MÁXIMO DE DOS CONSULTORIOS ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL; ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA, CENTRO DE ACUATERAPIA, CENTROS DE SALUD URBANO Y CLINICA DE MEDICINA FAMILIAR, CLÍNICAS DE EMERGENCIA Y CLÍNICAS GENERALES, UN MÁXIMO DE DOS CONSULTORIOS CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA EL TRATAMIENTO DE ENFERMEDADES CRÓNICAS, TALES COMO CENTROS DE HEMODIÁLISIS TRATAMIENTO DE QUIMIOTERAPIA Y RADIOTERAPIA, ETC..',
      'COMERCIO': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES SIN VENTA DE BEBIDAS ALCOHÓLICAS, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS SIN VENTA DE BEBIDAS ALCOHÓLICAS, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN O PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERÍAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE AGUA PURIFICADA POR MEDIOS AUTOMATIZADOS, ARTÍCULOS EN GENERAL DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL., UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, VINATERÍAS Y TIENDAS DE ARTÍCULOS SEXUALES PARA ADULTOS, VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, INSTALACIONES FIJAS Y PROVISIONALES PARA VENTA DE PRODUCTOS EN GENERAL, Y/O VENTA Y CONSUMO DE ALIMENTOS SIN VENTA DE BEBIDAS ALCOHÓLICAS. (ESTANQUILOS, FODTRUCKS, CONTENEDORES, ETC). EN NINGÚN CASO SE PERMITIRÁ LA PRODUCIÓN O MANUFACTURA MICROINDUSTRIAL O INDUSTRIAL, TIENDAS DE CONVENIENCIA.',
      'SERVICIOS Y ALIMENTOS PREPARADOS': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, CENTRO DE ATENCIÓN CORPORAL, SPA, SAUNA Y MASAJES, SANITARIOS PÚBLICOS, REGADERAS, SAUNA Y VAPOR PÚBLICO, SERVICIOS DE MENSAJERÍA Y PAQUETERÍA HASTA 160 M2 DE TERENO, SERVICIOS DE MUDANZAS, MENSAJERÍA Y PAQUETERÍA, CAFÉ INTERNET, FUENTES DE SODAS Y ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA, SIN VENTA DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA CAFÉ INTERNET, FUENTES DE SODAS, VENTA DE ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA SIN VENTA DE BEBIDAS ALCOHÓLICAS, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS, SIN O CON MÚSICA AMBIENTAL, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN MÚSICA, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS, TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS.',
      'ALOJAMIENTO': 'HOTELES, ALBERGUES, HOSTALES Y CASAS DE HUÉSPEDES.',
      'ENTRETENIMIENTO': 'CENTROS CULTURALES, TEATROS AL AIRE LIBRE Y FERIAS, SALONES PARA FIESTAS INFANTILES, CENTROS COMUNITARIOS.',
      'VEHÍCULOS': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA VENTA DE REFACIONES LUBRICANTES, ADITIVOS, Y SIMILARES, LANTAS Y ACESORIOS PARA VEHÍCULOS, MOTOCICLETAS Y BICICLETAS; SIN TALER DE REPARACIÓN, VENTA DE REFACIONES, LANTAS Y ACESORIOS PARA BICICLETAS; CON O SIN TALER DE REPARACIÓN.',
      'ASISTENCIA SOCIAL': 'INSTALACIONES DE ASISTENCIA, CENTROS DE INTEGRACIÓN, ASOCIACIONES DE PROTECIÓN, ORFANATOS, ASILOS DE ANCIANOS, CASA DE DÍA PARA ADULTOS MAYORES Y CASA DE CUNA.',
      'ASISTENCIA ANIMAL': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIOS, FARMACIAS VETERINARIAS, TIENDAS DE ACESORIOS PARA ANIMALES, CLÍNICAS VETERINARIAS SIN HOSPITALIZACIÓN NI ALBERGUE, CENTROS DE ADIESTRAMIENTO CANINO SIN ALBERGUE.',
      'RECREACIÓN Y DEPORTES': 'PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, SALAS DE GIMNASIA, GIMNASIO, ADIESTRAMIENTO FÍSICO, DANZA, YOGA Y ACTIVIDADES FÍSICAS, BOLICHE, BILAR Y JUEGOS DE MESA, SIN VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA JUEGOS ELECTRÓNICOS, MÁQUINAS DE VIDEO JUEGOS, ENTRETENIMIENTO Y JUEGOS ELECTROMECÁNICOS (JUEGOS DE HABILIDADES Y/O DESTREZA, NO DE AZAR), PLAZAS PÚBLICAS Y EXPLANADAS.',
      'ADMINISTRACIÓN': 'OFICINAS DE INSTITUCIONES DE ASISTENCIA, OFICINAS Y DESPACHOS DE SERVICIOS PROFESIONALES, DE CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, CONTABLES, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS, COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA OFICINA O CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, DE CONTABILIDAD, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS , COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, OFICINAS DE GOBIERNO EN GENERAL, DE ORGANISMOS GREMIALES Y ORGANIZACIONES CIVILES, POLÍTICAS, CULTURALES, DEPORTIVAS, RECREATIVAS Y RELIGIOSAS.',
      'ALMACENAMIENTO Y ABASTO': 'MERCADOS O TIANGUIS.',
      'COMUNICACIONES': 'ESTACIÓN DE RADIO O TV SIN AUDITORIO, ESTACIÓN DE RADIO O TV CON AUDITORIO.',
      'TRANSPORTE': 'ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS.',
      'SEGURIDAD Y DEFENSA': 'CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO.',
      'MICROINDUSTRIA': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA PRODUCIÓN ARTESANAL Y MICROINDUSTRIAL: DE ALIMENTOS (TORTILERÍAS, PANADERÍAS, PASTELERÍAS ETC.); TALERES MENORES DE HERERÍA, MADERERÍA, CANCELERÍA, VIDRIERÍA, EBANISTERÍA, TALABARTERÍA, TAPICERÍA, TORNOS, SUAJADOS, INYECIÓN DE PLÁSTICO, CARPINTERÍA, Y VESTIR, CALZADO Y BOLSAS (SASTRERÍA, COSTURERÍA, CASAS DE MODA); ELABORACIÓN DE PIEZAS DE JOYERÍA Y ORFEBRERÍA; JUGUETES DE DIVERSOS TIPOS E INSTRUMENTOS MUSICALES, Y LABRADO, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PRODUCIÓN DE ARTÍCULOS DE PAPEL, CARTÓN O CARTONCILO; PRODUCIÓN DE ARTÍCULOS DE VIDRIO Y CERÁMICOS NO ESTRUCTURALES; PRODUCIÓN DE VELAS Y JABONES.',
      'INDUSTRIA EN GENERAL': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, EDICIÓN E IMPRESIÓN DE PERIÓDICOS, REVISTAS, LIBROS, CORECIÓN DE ESTILO Y COMPOSICIÓN TIPOGRÁFICA, ENCUADERNACIÓN, PRODUCIÓN DE FOTOGRABADOS, CLICHÉS, PLACAS TIPOGRÁFICAS, PLACAS DE OFSET Y LITOGRAFÍA, SELOS METÁLICOS Y DE GOMA, MATERIALES PARA FOTOCOMPOSICIÓN A NIVEL MICRO INDUSTRIAL O ARTESANAL, FOTOLITO.',
      'EQUIPAMIENTO': 'PUNTO DE CARGA ELÉCTRICA PARA VEHÍCULOS.',
      'AGROPECUARIO': 'VIVEROS E INVERNADEROS PARA PRODUCIÓN DE PLANTAS, VEGETALES, PASTOS Y ÁRBOLES FRUTALES; HUERTAS Y VIÑEDOS.',
    },
  },
  'HMB 3': {
    'Habitacional Mixto Densidad Media': {
      'VIVIENDA': 'HABITACIONAL UNIFAMILIAR, HABITACIONAL PLURIFAMILIAR.',
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL, OFICINAS CON SERVICIOS DE EDUCACIÓN VIRTUAL O A DISTANCIA, JARDINES BOTÁNICOS, GALERÍAS DE ARTE, CENTROS DE EXPOSICIONES TEMPORALES Y MUSEOS, BIBLIOTECAS Y HEMEROTECAS, LUDOTECAS.',
      'SALUD': 'CONSULTORIOS PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL CONSULTORIOS DE ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA; ALCOHÓLICOS ANÓNIMOS Y NEURÓTICOS ANÓNIMOS; Y LABORATORIOS DE ANÁLISIS CLÍNICOS, UN MÁXIMO DE DOS CONSULTORIOS ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL; ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA, CENTRO DE ACUATERAPIA, CENTROS DE SALUD URBANO Y CLINICA DE MEDICINA FAMILIAR, CLÍNICAS DE EMERGENCIA Y CLÍNICAS GENERALES, UN MÁXIMO DE DOS CONSULTORIOS CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA EL TRATAMIENTO DE ENFERMEDADES CRÓNICAS, TALES COMO CENTROS DE HEMODIÁLISIS TRATAMIENTO DE QUIMIOTERAPIA Y RADIOTERAPIA, ETC..',
      'COMERCIO': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES SIN VENTA DE BEBIDAS ALCOHÓLICAS, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS SIN VENTA DE BEBIDAS ALCOHÓLICAS, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN O PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERÍAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE AGUA PURIFICADA POR MEDIOS AUTOMATIZADOS, ARTÍCULOS EN GENERAL DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL., UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, VINATERÍAS Y TIENDAS DE ARTÍCULOS SEXUALES PARA ADULTOS, VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, INSTALACIONES FIJAS Y PROVISIONALES PARA VENTA DE PRODUCTOS EN GENERAL, Y/O VENTA Y CONSUMO DE ALIMENTOS SIN VENTA DE BEBIDAS ALCOHÓLICAS. (ESTANQUILOS, FODTRUCKS, CONTENEDORES, ETC). EN NINGÚN CASO SE PERMITIRÁ LA PRODUCIÓN O MANUFACTURA MICROINDUSTRIAL O INDUSTRIAL, TIENDAS DE CONVENIENCIA.',
      'SERVICIOS Y ALIMENTOS PREPARADOS': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, CENTRO DE ATENCIÓN CORPORAL, SPA, SAUNA Y MASAJES, SANITARIOS PÚBLICOS, REGADERAS, SAUNA Y VAPOR PÚBLICO, SERVICIOS DE MENSAJERÍA Y PAQUETERÍA HASTA 160 M2 DE TERENO, SERVICIOS DE MUDANZAS, MENSAJERÍA Y PAQUETERÍA, CAFÉ INTERNET, FUENTES DE SODAS Y ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA, SIN VENTA DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA CAFÉ INTERNET, FUENTES DE SODAS, VENTA DE ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA SIN VENTA DE BEBIDAS ALCOHÓLICAS, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS, SIN O CON MÚSICA AMBIENTAL, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN MÚSICA, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS, TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS.',
      'ALOJAMIENTO': 'HOTELES, ALBERGUES, HOSTALES Y CASAS DE HUÉSPEDES.',
      'ENTRETENIMIENTO': 'CENTROS CULTURALES, TEATROS AL AIRE LIBRE Y FERIAS, SALONES PARA FIESTAS INFANTILES, CENTROS COMUNITARIOS.',
      'VEHÍCULOS': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA VENTA DE REFACIONES LUBRICANTES, ADITIVOS, Y SIMILARES, LANTAS Y ACESORIOS PARA VEHÍCULOS, MOTOCICLETAS Y BICICLETAS; SIN TALER DE REPARACIÓN, VENTA DE REFACIONES, LANTAS Y ACESORIOS PARA BICICLETAS; CON O SIN TALER DE REPARACIÓN.',
      'ASISTENCIA SOCIAL': 'INSTALACIONES DE ASISTENCIA, CENTROS DE INTEGRACIÓN, ASOCIACIONES DE PROTECIÓN, ORFANATOS, ASILOS DE ANCIANOS, CASA DE DÍA PARA ADULTOS MAYORES Y CASA DE CUNA.',
      'ASISTENCIA ANIMAL': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIOS, FARMACIAS VETERINARIAS, TIENDAS DE ACESORIOS PARA ANIMALES, CLÍNICAS VETERINARIAS SIN HOSPITALIZACIÓN NI ALBERGUE, CENTROS DE ADIESTRAMIENTO CANINO SIN ALBERGUE.',
      'RECREACIÓN Y DEPORTES': 'PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, SALAS DE GIMNASIA, GIMNASIO, ADIESTRAMIENTO FÍSICO, DANZA, YOGA Y ACTIVIDADES FÍSICAS, BOLICHE, BILAR Y JUEGOS DE MESA, SIN VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA JUEGOS ELECTRÓNICOS, MÁQUINAS DE VIDEO JUEGOS, ENTRETENIMIENTO Y JUEGOS ELECTROMECÁNICOS (JUEGOS DE HABILIDADES Y/O DESTREZA, NO DE AZAR), PLAZAS PÚBLICAS Y EXPLANADAS.',
      'ADMINISTRACIÓN': 'OFICINAS DE INSTITUCIONES DE ASISTENCIA, OFICINAS Y DESPACHOS DE SERVICIOS PROFESIONALES, DE CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, CONTABLES, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS, COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA OFICINA O CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, DE CONTABILIDAD, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS , COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, OFICINAS DE GOBIERNO EN GENERAL, DE ORGANISMOS GREMIALES Y ORGANIZACIONES CIVILES, POLÍTICAS, CULTURALES, DEPORTIVAS, RECREATIVAS Y RELIGIOSAS.',
      'ALMACENAMIENTO Y ABASTO': 'MERCADOS O TIANGUIS.',
      'COMUNICACIONES': 'ESTACIÓN DE RADIO O TV SIN AUDITORIO, ESTACIÓN DE RADIO O TV CON AUDITORIO.',
      'TRANSPORTE': 'ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS.',
      'SEGURIDAD Y DEFENSA': 'CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO.',
      'MICROINDUSTRIA': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA PRODUCIÓN ARTESANAL Y MICROINDUSTRIAL: DE ALIMENTOS (TORTILERÍAS, PANADERÍAS, PASTELERÍAS ETC.); TALERES MENORES DE HERERÍA, MADERERÍA, CANCELERÍA, VIDRIERÍA, EBANISTERÍA, TALABARTERÍA, TAPICERÍA, TORNOS, SUAJADOS, INYECIÓN DE PLÁSTICO, CARPINTERÍA, Y VESTIR, CALZADO Y BOLSAS (SASTRERÍA, COSTURERÍA, CASAS DE MODA); ELABORACIÓN DE PIEZAS DE JOYERÍA Y ORFEBRERÍA; JUGUETES DE DIVERSOS TIPOS E INSTRUMENTOS MUSICALES, Y LABRADO, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PRODUCIÓN DE ARTÍCULOS DE PAPEL, CARTÓN O CARTONCILO; PRODUCIÓN DE ARTÍCULOS DE VIDRIO Y CERÁMICOS NO ESTRUCTURALES; PRODUCIÓN DE VELAS Y JABONES.',
      'INDUSTRIA EN GENERAL': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, EDICIÓN E IMPRESIÓN DE PERIÓDICOS, REVISTAS, LIBROS, CORECIÓN DE ESTILO Y COMPOSICIÓN TIPOGRÁFICA, ENCUADERNACIÓN, PRODUCIÓN DE FOTOGRABADOS, CLICHÉS, PLACAS TIPOGRÁFICAS, PLACAS DE OFSET Y LITOGRAFÍA, SELOS METÁLICOS Y DE GOMA, MATERIALES PARA FOTOCOMPOSICIÓN A NIVEL MICRO INDUSTRIAL O ARTESANAL, FOTOLITO.',
      'EQUIPAMIENTO': 'PUNTO DE CARGA ELÉCTRICA PARA VEHÍCULOS.',
      'AGROPECUARIO': 'VIVEROS E INVERNADEROS PARA PRODUCIÓN DE PLANTAS, VEGETALES, PASTOS Y ÁRBOLES FRUTALES; HUERTAS Y VIÑEDOS.',
    },
  },
  'HMZM 2': {
    'Habitacional Mixto Zona de Monumentos': {
      'VIVIENDA': 'HABITACIONAL UNIFAMILIAR, HABITACIONAL PLURIFAMILIAR.',
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL, JARDINES BOTÁNICOS, GALERÍAS DE ARTE, CENTROS DE EXPOSICIONES TEMPORALES Y MUSEOS, BIBLIOTECAS Y HEMEROTECAS, LUDOTECAS.',
      'SALUD': 'CONSULTORIOS PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL CONSULTORIOS DE ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA; ALCOHÓLICOS ANÓNIMOS Y NEURÓTICOS ANÓNIMOS; Y LABORATORIOS DE ANÁLISIS CLÍNICOS, UN MÁXIMO DE DOS CONSULTORIOS ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL; ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA, CENTRO DE ACUATERAPIA, CENTROS DE SALUD URBANO Y CLINICA DE MEDICINA FAMILIAR, CLÍNICAS DE EMERGENCIA Y CLÍNICAS GENERALES, UN MÁXIMO DE DOS CONSULTORIOS CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA EL TRATAMIENTO DE ENFERMEDADES CRÓNICAS, TALES COMO CENTROS DE HEMODIÁLISIS TRATAMIENTO DE QUIMIOTERAPIA Y RADIOTERAPIA, ETC..',
      'COMERCIO': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES SIN VENTA DE BEBIDAS ALCOHÓLICAS, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS SIN VENTA DE BEBIDAS ALCOHÓLICAS, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN O PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERÍAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE AGUA PURIFICADA POR MEDIOS AUTOMATIZADOS, ARTÍCULOS EN GENERAL DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL., UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 VENTA DE BEBIDAS ALCOHÓLICAS EN ENVASE CERADO, VINATERÍAS Y TIENDAS DE ARTÍCULOS SEXUALES PARA ADULTOS, VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA DE GRANOS, SEMILAS, FORAJES, CHILES, INSTALACIONES FIJAS Y PROVISIONALES PARA VENTA DE PRODUCTOS EN GENERAL, Y/O VENTA Y CONSUMO DE ALIMENTOS SIN VENTA DE BEBIDAS ALCOHÓLICAS. (ESTANQUILOS, FODTRUCKS, CONTENEDORES, ETC). EN NINGÚN CASO SE PERMITIRÁ LA PRODUCIÓN O MANUFACTURA MICROINDUSTRIAL O INDUSTRIAL, TIENDAS DE CONVENIENCIA.',
      'SERVICIOS Y ALIMENTOS PREPARADOS': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, CENTRO DE ATENCIÓN CORPORAL, SPA, SAUNA Y MASAJES, SANITARIOS PÚBLICOS, REGADERAS, SAUNA Y VAPOR PÚBLICO, SERVICIOS DE MENSAJERÍA Y PAQUETERÍA HASTA 160 M2 DE TERENO, CAFÉ INTERNET, FUENTES DE SODAS Y ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA, SIN VENTA DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA CAFÉ INTERNET, FUENTES DE SODAS, VENTA DE ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA SIN VENTA DE BEBIDAS ALCOHÓLICAS, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS, SIN O CON MÚSICA AMBIENTAL, LONCHERÍAS, FONDAS, CAFETERÍAS, TAQUERÍAS O RESTAURANTES; SIN VENTA DE BEBIDAS ALCOHÓLICAS CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN O CON MÚSICA SUJETA A LAS NORMAS DE EMISIONES SONORAS DEL REGLAMENTO AMBIENTAL DEL MUNICIPIO DE QUERÉTARO Y LA NOM-081-SEMARNAT-1994, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN MÚSICA, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS, TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS.',
      'ALOJAMIENTO': 'HOTELES, ALBERGUES, HOSTALES Y CASAS DE HUÉSPEDES.',
      'ENTRETENIMIENTO': 'CENTROS CULTURALES, TEATROS AL AIRE LIBRE Y FERIAS, SALONES PARA FIESTAS INFANTILES, CENTROS COMUNITARIOS.',
      'VEHÍCULOS': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA VENTA DE REFACIONES LUBRICANTES, ADITIVOS, Y SIMILARES, LANTAS Y ACESORIOS PARA VEHÍCULOS, MOTOCICLETAS Y BICICLETAS; SIN TALER DE REPARACIÓN, VENTA DE REFACIONES, LANTAS Y ACESORIOS PARA BICICLETAS; CON O SIN TALER DE REPARACIÓN.',
      'ASISTENCIA SOCIAL': 'INSTALACIONES DE ASISTENCIA, CENTROS DE INTEGRACIÓN, ASOCIACIONES DE PROTECIÓN, ORFANATOS, ASILOS DE ANCIANOS, CASA DE DÍA PARA ADULTOS MAYORES Y CASA DE CUNA.',
      'ASISTENCIA ANIMAL': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIOS, FARMACIAS VETERINARIAS, TIENDAS DE ACESORIOS PARA ANIMALES, CLÍNICAS VETERINARIAS SIN HOSPITALIZACIÓN NI ALBERGUE, CENTROS DE ADIESTRAMIENTO CANINO SIN ALBERGUE.',
      'RECREACIÓN Y DEPORTES': 'PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, SALAS DE GIMNASIA, GIMNASIO, ADIESTRAMIENTO FÍSICO, DANZA, YOGA Y ACTIVIDADES FÍSICAS, BOLICHE, BILAR Y JUEGOS DE MESA, SIN VENTA Y/O CONSUMO DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA JUEGOS ELECTRÓNICOS, MÁQUINAS DE VIDEO JUEGOS, ENTRETENIMIENTO Y JUEGOS ELECTROMECÁNICOS (JUEGOS DE HABILIDADES Y/O DESTREZA, NO DE AZAR), PLAZAS PÚBLICAS Y EXPLANADAS.',
      'ADMINISTRACIÓN': 'OFICINAS DE INSTITUCIONES DE ASISTENCIA, OFICINAS Y DESPACHOS DE SERVICIOS PROFESIONALES, DE CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, CONTABLES, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS, COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA OFICINA O CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, DE CONTABILIDAD, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS , COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL, OFICINAS DE GOBIERNO EN GENERAL, DE ORGANISMOS GREMIALES Y ORGANIZACIONES CIVILES, POLÍTICAS, CULTURALES, DEPORTIVAS, RECREATIVAS Y RELIGIOSAS.',
      'ALMACENAMIENTO Y ABASTO': 'MERCADOS O TIANGUIS.',
      'COMUNICACIONES': 'ESTACIÓN DE RADIO O TV SIN AUDITORIO, ESTACIÓN DE RADIO O TV CON AUDITORIO.',
      'TRANSPORTE': 'ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS.',
      'SEGURIDAD Y DEFENSA': 'CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO.',
      'MICROINDUSTRIA': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA PRODUCIÓN ARTESANAL Y MICROINDUSTRIAL: DE ALIMENTOS (TORTILERÍAS, PANADERÍAS, PASTELERÍAS ETC.); TALERES MENORES DE HERERÍA, MADERERÍA, CANCELERÍA, VIDRIERÍA, EBANISTERÍA, TALABARTERÍA, TAPICERÍA, TORNOS, SUAJADOS, INYECIÓN DE PLÁSTICO, CARPINTERÍA, Y VESTIR, CALZADO Y BOLSAS (SASTRERÍA, COSTURERÍA, CASAS DE MODA); ELABORACIÓN DE PIEZAS DE JOYERÍA Y ORFEBRERÍA; JUGUETES DE DIVERSOS TIPOS E INSTRUMENTOS MUSICALES, Y LABRADO, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PRODUCIÓN DE ARTÍCULOS DE PAPEL, CARTÓN O CARTONCILO; PRODUCIÓN DE ARTÍCULOS DE VIDRIO Y CERÁMICOS NO ESTRUCTURALES; PRODUCIÓN DE VELAS Y JABONES.',
      'INDUSTRIA EN GENERAL': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, EDICIÓN E IMPRESIÓN DE PERIÓDICOS, REVISTAS, LIBROS, CORECIÓN DE ESTILO Y COMPOSICIÓN TIPOGRÁFICA, ENCUADERNACIÓN, PRODUCIÓN DE FOTOGRABADOS, CLICHÉS, PLACAS TIPOGRÁFICAS, PLACAS DE OFSET Y LITOGRAFÍA, SELOS METÁLICOS Y DE GOMA, MATERIALES PARA FOTOCOMPOSICIÓN A NIVEL MICRO INDUSTRIAL O ARTESANAL, FOTOLITO.',
      'EQUIPAMIENTO': 'PUNTO DE CARGA ELÉCTRICA PARA VEHÍCULOS.',
      'AGROPECUARIO': 'VIVEROS E INVERNADEROS PARA PRODUCIÓN DE PLANTAS, VEGETALES, PASTOS Y ÁRBOLES FRUTALES; HUERTAS Y VIÑEDOS.',
    },
  },
  'HA 4': {
    'Habitacional Densidad Muy Alta': {
      'VIVIENDA': 'HABITACIONAL UNIFAMILIAR, HABITACIONAL PLURIFAMILIAR.',
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL.',
      'RECREACIÓN Y DEPORTES': 'PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, PLAZAS PÚBLICAS Y EXPLANADAS.',
      'TRANSPORTE': 'ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS.',
      'SEGURIDAD Y DEFENSA': 'CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO.',
    },
  },
  'HB 3': {
    'Habitacional Densidad Alta': {
      'VIVIENDA': 'HABITACIONAL UNIFAMILIAR, HABITACIONAL PLURIFAMILIAR.',
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL, GALERÍAS DE ARTE, BIBLIOTECAS Y HEMEROTECAS, LUDOTECAS.',
      'SALUD': 'UN MÁXIMO DE DOS CONSULTORIOS ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL; ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA.',
      'COMERCIO': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES SIN VENTA DE BEBIDAS ALCOHÓLICAS, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS SIN VENTA DE BEBIDAS ALCOHÓLICAS, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN O PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERÍAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE AGUA PURIFICADA POR MEDIOS AUTOMATIZADOS, ARTÍCULOS EN GENERAL DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL., UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA DE GRANOS, SEMILAS, FORAJES, CHILES.',
      'SERVICIOS Y ALIMENTOS PREPARADOS': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA CAFÉ INTERNET, FUENTES DE SODAS, VENTA DE ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA SIN VENTA DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN MÚSICA, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS.',
      'VEHÍCULOS': 'VENTA DE REFACIONES, LANTAS Y ACESORIOS PARA BICICLETAS; CON O SIN TALER DE REPARACIÓN.',
      'ASISTENCIA ANIMAL': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIOS, FARMACIAS VETERINARIAS, TIENDAS DE ACESORIOS PARA ANIMALES.',
      'RECREACIÓN Y DEPORTES': 'PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, SALAS DE GIMNASIA, GIMNASIO, ADIESTRAMIENTO FÍSICO, DANZA, YOGA Y ACTIVIDADES FÍSICAS, PLAZAS PÚBLICAS Y EXPLANADAS.',
      'ADMINISTRACIÓN': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA OFICINA O CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, DE CONTABILIDAD, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS, COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL.',
      'TRANSPORTE': 'ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS.',
      'SEGURIDAD Y DEFENSA': 'CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO.',
      'MICROINDUSTRIA': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA PRODUCIÓN ARTESANAL Y MICROINDUSTRIAL: DE ALIMENTOS (TORTILERÍAS, PANADERÍAS, PASTELERÍAS ETC.); TALERES MENORES DE HERERÍA, MADERERÍA, CANCELERÍA, VIDRIERÍA, EBANISTERÍA, TALABARTERÍA, TAPICERÍA, TORNOS, SUAJADOS, INYECIÓN DE PLÁSTICO, CARPINTERÍA, Y VESTIR, CALZADO Y BOLSAS (SASTRERÍA, COSTURERÍA, CASAS DE MODA); ELABORACIÓN DE PIEZAS DE JOYERÍA Y ORFEBRERÍA; JUGUETES DE DIVERSOS TIPOS E INSTRUMENTOS MUSICALES, Y LABRADO, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PRODUCIÓN DE ARTÍCULOS DE PAPEL, CARTÓN O CARTONCILO; PRODUCIÓN DE ARTÍCULOS DE VIDRIO Y CERÁMICOS NO ESTRUCTURALES; PRODUCIÓN DE VELAS Y JABONES.',
      'INDUSTRIA EN GENERAL': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, EDICIÓN E IMPRESIÓN DE PERIÓDICOS, REVISTAS, LIBROS, CORECIÓN DE ESTILO Y COMPOSICIÓN TIPOGRÁFICA, ENCUADERNACIÓN, PRODUCIÓN DE FOTOGRABADOS, CLICHÉS, PLACAS TIPOGRÁFICAS, PLACAS DE OFSET Y LITOGRAFÍA, SELOS METÁLICOS Y DE GOMA, MATERIALES PARA FOTOCOMPOSICIÓN A NIVEL MICRO INDUSTRIAL O ARTESANAL, FOTOLITO.',
    },
  },
  'HC 2+1R': {
    'Habitacional Densidad Media': {
      'VIVIENDA': 'HABITACIONAL UNIFAMILIAR, HABITACIONAL PLURIFAMILIAR.',
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL, GALERÍAS DE ARTE, BIBLIOTECAS Y HEMEROTECAS, LUDOTECAS.',
      'SALUD': 'UN MÁXIMO DE DOS CONSULTORIOS ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL; ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA.',
      'COMERCIO': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES SIN VENTA DE BEBIDAS ALCOHÓLICAS, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS SIN VENTA DE BEBIDAS ALCOHÓLICAS, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN O PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERÍAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE AGUA PURIFICADA POR MEDIOS AUTOMATIZADOS, ARTÍCULOS EN GENERAL DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL., UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA DE GRANOS, SEMILAS, FORAJES, CHILES.',
      'SERVICIOS Y ALIMENTOS PREPARADOS': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA CAFÉ INTERNET, FUENTES DE SODAS, VENTA DE ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA SIN VENTA DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN MÚSICA, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS.',
      'VEHÍCULOS': 'VENTA DE REFACIONES, LANTAS Y ACESORIOS PARA BICICLETAS; CON O SIN TALER DE REPARACIÓN.',
      'ASISTENCIA ANIMAL': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIOS, FARMACIAS VETERINARIAS, TIENDAS DE ACESORIOS PARA ANIMALES.',
      'RECREACIÓN Y DEPORTES': 'PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, SALAS DE GIMNASIA, GIMNASIO, ADIESTRAMIENTO FÍSICO, DANZA, YOGA Y ACTIVIDADES FÍSICAS, PLAZAS PÚBLICAS Y EXPLANADAS.',
      'ADMINISTRACIÓN': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA OFICINA O CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, DE CONTABILIDAD, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS, COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL.',
      'TRANSPORTE': 'ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS.',
      'SEGURIDAD Y DEFENSA': 'CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO.',
      'MICROINDUSTRIA': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA PRODUCIÓN ARTESANAL Y MICROINDUSTRIAL: DE ALIMENTOS (TORTILERÍAS, PANADERÍAS, PASTELERÍAS ETC.); TALERES MENORES DE HERERÍA, MADERERÍA, CANCELERÍA, VIDRIERÍA, EBANISTERÍA, TALABARTERÍA, TAPICERÍA, TORNOS, SUAJADOS, INYECIÓN DE PLÁSTICO, CARPINTERÍA, Y VESTIR, CALZADO Y BOLSAS (SASTRERÍA, COSTURERÍA, CASAS DE MODA); ELABORACIÓN DE PIEZAS DE JOYERÍA Y ORFEBRERÍA; JUGUETES DE DIVERSOS TIPOS E INSTRUMENTOS MUSICALES, Y LABRADO, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PRODUCIÓN DE ARTÍCULOS DE PAPEL, CARTÓN O CARTONCILO; PRODUCIÓN DE ARTÍCULOS DE VIDRIO Y CERÁMICOS NO ESTRUCTURALES; PRODUCIÓN DE VELAS Y JABONES.',
      'INDUSTRIA EN GENERAL': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, EDICIÓN E IMPRESIÓN DE PERIÓDICOS, REVISTAS, LIBROS, CORECIÓN DE ESTILO Y COMPOSICIÓN TIPOGRÁFICA, ENCUADERNACIÓN, PRODUCIÓN DE FOTOGRABADOS, CLICHÉS, PLACAS TIPOGRÁFICAS, PLACAS DE OFSET Y LITOGRAFÍA, SELOS METÁLICOS Y DE GOMA, MATERIALES PARA FOTOCOMPOSICIÓN A NIVEL MICRO INDUSTRIAL O ARTESANAL, FOTOLITO.',
    },
  },
  'HD 2': {
    'Habitacional Densidad Baja': {
      'VIVIENDA': 'HABITACIONAL UNIFAMILIAR, HABITACIONAL PLURIFAMILIAR.',
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL.',
      'RECREACIÓN Y DEPORTES': 'PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, PLAZAS PÚBLICAS Y EXPLANADAS.',
      'TRANSPORTE': 'ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS.',
      'SEGURIDAD Y DEFENSA': 'CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO.',
    },
  },
  'HZM 2': {
    'Habitacional Zona de Monumentos': {
      'VIVIENDA': 'HABITACIONAL UNIFAMILIAR, HABITACIONAL PLURIFAMILIAR.',
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL, GALERÍAS DE ARTE, BIBLIOTECAS Y HEMEROTECAS, LUDOTECAS.',
      'SALUD': 'UN MÁXIMO DE DOS CONSULTORIOS ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL; ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA.',
      'COMERCIO': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA O RENTA DE ROPA Y CALZADO, MERCERÍAS Y BONETERÍAS, ARTÍCULOS DOMÉSTICOS Y DE LIMPIEZA, LIBROS O REVISTAS, PRODUCTOS HOMEOPÁTICOS, ARTESANÍAS, CUADROS Y MARCOS, ABAROTES SIN VENTA DE BEBIDAS ALCOHÓLICAS, FRUTAS Y LEGUMBRES, VIVEROS PARA VENTA DE PLANTAS DE ORNATO, MISCELÁNEAS SIN VENTA DE BEBIDAS ALCOHÓLICAS, RECAUDERÍAS, TIENDAS NATURISTAS, ARTÍCULOS PARA FIESTAS, VENTA DE PAN O PASTELES, CARNICERÍAS, POLERÍAS Y PESCADERÍAS, TAMALERÍAS, LECHERÍAS, CREMERÍAS, EMBUTIDOS Y SALCHICHONERÍAS, HUEVO AL MENUDEO, PALETERÍAS, NEVERÍAS Y DULCERÍAS, COCINA ECONÓMICA (SOLO PARA LEVAR), PAPELERÍAS Y FOTOCOPIAS, ÚTILES ESCOLARES, DE OFICINA Y DE DIBUJO, VENTA DE ARTÍCULOS IMPRESOS, LOTERÍA Y PRONÓSTICOS DEPORTIVOS, JOYERÍAS Y RELOJERÍAS, FARMACIAS, BOTICAS, PERFUMERÍAS Y COSMÉTICOS, REGALOS, FERETERÍAS, FLORERÍAS, VIVEROS DE PLANTAS DE ORNATO, VENTA DE AGUA PURIFICADA POR MEDIOS AUTOMATIZADOS, ARTÍCULOS EN GENERAL DE CANASTA BÁSICA (SIN SERVICIO), VENTA DE GRANOS, SEMILAS, FORAJES, CHILES Y MOLINOS DE NIXTAMAL., UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2 PARA VENTA DE GRANOS, SEMILAS, FORAJES, CHILES.',
      'SERVICIOS Y ALIMENTOS PREPARADOS': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA CAFÉ INTERNET, FUENTES DE SODAS, VENTA DE ALIMENTOS PREPARADOS, JUGOS Y LICUADOS, COCINAS ECONÓMICAS, TORTERÍA Y ANTOJERÍA SIN VENTA DE BEBIDAS ALCOHÓLICAS, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA LONCHERÍA, FONDA, CAFETERÍA, TAQUERÍA O RESTAURANTE; SIN VENTA DE BEBIDAS ALCOHÓLICAS SIN MÚSICA, UN MÁXIMO DE UN LOCAL ANEXO A VIVIENDA, CON SUPERFICIE MÁXIMA DE 40M2, PARA TALER DE REPARACIÓN DE ELECTRODOMÉSTICOS Y ELECTRÓNICOS.',
      'VEHÍCULOS': 'VENTA DE REFACIONES, LANTAS Y ACESORIOS PARA BICICLETAS; CON O SIN TALER DE REPARACIÓN.',
      'ASISTENCIA ANIMAL': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA ESTÉTICAS CANINAS (SALONES DE CORTE), DISPENSARIOS VETERINARIOS, FARMACIAS VETERINARIAS, TIENDAS DE ACESORIOS PARA ANIMALES.',
      'RECREACIÓN Y DEPORTES': 'PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, SALAS DE GIMNASIA, GIMNASIO, ADIESTRAMIENTO FÍSICO, DANZA, YOGA Y ACTIVIDADES FÍSICAS, PLAZAS PÚBLICAS Y EXPLANADAS.',
      'ADMINISTRACIÓN': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA OFICINA O CONSULTORÍA, NOTARIALES, JURÍDICOS, ADUANALES, FINANCIEROS, DE CONTABILIDAD, AUDITORIA, AGENCIAS MATRIMONIALES, DE VIAJES, NOTICIAS, PUBLICIDAD, RELACIONES PÚBLICAS, COBRANZAS, COLOCACIÓN Y ADMINISTRACIÓN DE PERSONAL.',
      'TRANSPORTE': 'ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS.',
      'SEGURIDAD Y DEFENSA': 'CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO.',
      'MICROINDUSTRIA': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PARA PRODUCIÓN ARTESANAL Y MICROINDUSTRIAL: DE ALIMENTOS (TORTILERÍAS, PANADERÍAS, PASTELERÍAS ETC.); TALERES MENORES DE HERERÍA, MADERERÍA, CANCELERÍA, VIDRIERÍA, EBANISTERÍA, TALABARTERÍA, TAPICERÍA, TORNOS, SUAJADOS, INYECIÓN DE PLÁSTICO, CARPINTERÍA, Y VESTIR, CALZADO Y BOLSAS (SASTRERÍA, COSTURERÍA, CASAS DE MODA); ELABORACIÓN DE PIEZAS DE JOYERÍA Y ORFEBRERÍA; JUGUETES DE DIVERSOS TIPOS E INSTRUMENTOS MUSICALES, Y LABRADO, UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, PRODUCIÓN DE ARTÍCULOS DE PAPEL, CARTÓN O CARTONCILO; PRODUCIÓN DE ARTÍCULOS DE VIDRIO Y CERÁMICOS NO ESTRUCTURALES; PRODUCIÓN DE VELAS Y JABONES.',
      'INDUSTRIA EN GENERAL': 'UN MÁXIMO DE DOS LOCALES ANEXOS A VIVIENDA, CON SUPERFICIE MÁXIMA CONJUNTA DE 40M2, EDICIÓN E IMPRESIÓN DE PERIÓDICOS, REVISTAS, LIBROS, CORECIÓN DE ESTILO Y COMPOSICIÓN TIPOGRÁFICA, ENCUADERNACIÓN, PRODUCIÓN DE FOTOGRABADOS, CLICHÉS, PLACAS TIPOGRÁFICAS, PLACAS DE OFSET Y LITOGRAFÍA, SELOS METÁLICOS Y DE GOMA, MATERIALES PARA FOTOCOMPOSICIÓN A NIVEL MICRO INDUSTRIAL O ARTESANAL, FOTOLITO.',
    },
  },
  'EQ': {
    'Equipamiento': {
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL, ESCUELAS PRIMARIAS, SECUNDARIAS, TÉCNICAS Y TELESECUNDARIAS, PREPARATORIAS, VOCACIONALES, BACHILERATO TÉCNICOS, ESCUELAS DE CAPACITACIÓN, EDUCACIÓN TÉCNICOS, ESCUELAS DE CAPACITACIÓN, EDUCACIÓN SEMI-PRESENCIAL Y ACADEMIAS, POLITÉCNICOS, SISTEMAS TECNOLÓGICOS, UNIVERSIDADES, ESCUELAS NORMALES, CENTROS DE ESTUDIO DE POSTGRADO, CENTROS Y LABORATORIOS DE INVESTIGACIÓN, OFICINAS CON SERVICIOS DE EDUCACIÓN VIRTUAL O A DISTANCIA, JARDINES BOTÁNICOS, PLANETARIOS, OBSERVATORIOS Y ACUARIOS, GALERÍAS DE ARTE, CENTROS DE EXPOSICIONES TEMPORALES Y MUSEOS, ARCHIVOS, CENTROS PROCESADORES DE INFORMACIÓN Y CENTROS DE INFORMACIÓN, BIBLIOTECAS Y HEMEROTECAS, LUDOTECAS.',
      'SALUD': 'CONSULTORIOS PARA ODONTÓLOGOS, OFTALMÓLOGOS, QUIROPRÁCTICOS, NUTRIÓLOGOS, PSICÓLOGOS, Y MÉDICOS EN GENERAL CONSULTORIOS DE ATENCIÓN DE ADICIONES, PLANIFICACIÓN FAMILIAR, TERAPIA OCUPACIONAL Y DEL HABLA; ALCOHÓLICOS ANÓNIMOS Y NEURÓTICOS ANÓNIMOS; Y LABORATORIOS DE ANÁLISIS CLÍNICOS, ANEXOS, CENTROS DE REHABILITACIÓN DE ALCOHÓLICOS Y DROGADICTOS, CENTRO DE ACUATERAPIA, CENTROS DE SALUD URBANO Y CLINICA DE MEDICINA FAMILIAR, CLÍNICAS DE EMERGENCIA Y CLÍNICAS GENERALES, HOSPITAL GENERAL, DE URGENCIAS, DE ESPECIALIDADES, CENTRO DE TRATAMIENTO DE ENFERMEDADES CRÓNICAS, TALES COMO CENTROS DE HEMODIÁLISIS TRATAMIENTO DE QUMIOTERAPIA Y RADIOTERAPIA, ETC..',
      'COMERCIO': 'COMPRAVENTA DE MATERIAL DE DESPERDICIOS NO INDUSTRIALES SUSCEPTIBLES DE RECICLAJE (ÚNICAMENTE SEPARACIÓN).',
      'SERVICIOS Y ALIMENTOS PREPARADOS': 'SANITARIOS PÚBLICOS, REGADERAS, SAUNA Y VAPOR PÚBLICO.',
      'ENTRETENIMIENTO': 'AUDITORIOS, TEATROS, CINES, SALAS DE CONCIERTO O CINETECAS, CENTROS CULTURALES, CENTROS DE CONVENCIONES, TEATROS AL AIRE LIBRE Y FERIAS, CENTROS COMUNITARIOS.',
      'ASISTENCIA ANIMAL': 'CLÍNICAS VETERINARIAS SIN HOSPITALIZACIÓN NI ALBERGUE, HOSPITALES VETERINARIOS.',
      'RECREACIÓN Y DEPORTES': 'CANCHAS DEPORTIVAS, ALBERCAS, CENTROS DEPORTIVOS, PISTAS DE PATINAJE, PRÁCTICA DE GOLF, SQUASH Y GOTCHA, PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, SALAS DE GIMNASIA, GIMNASIO, ADIESTRAMIENTO FÍSICO, DANZA, YOGA Y ACTIVIDADES FÍSICAS, PLAZAS PÚBLICAS Y EXPLANADAS.',
      'ADMINISTRACIÓN': 'OFICINAS DE INSTITUCIONES DE ASISTENCIA, OFICINAS DE GOBIERNO EN GENERAL, DE ORGANISMOS GREMIALES Y ORGANIZACIONES CIVILES, POLÍTICAS, CULTURALES, DEPORTIVAS, RECREATIVAS Y RELIGIOSAS, REPRESENTACIONES OFICIALES, DIPLOMÁTICAS Y CONSULARES, ESTATALES O GUBERNAMENTALES.',
      'ALMACENAMIENTO Y ABASTO': 'BODEGAS DE ACOPIO DE PRODUCTOS NO PERECEDEROS (CON O SIN OFICINAS), CENTRAL O MERCADO DE ABASTOS, MERCADOS O TIANGUIS.',
      'COMUNICACIONES': 'AGENCIA DE COREOS, TELÉGRAFOS Y TELÉFONOS, ESTACIÓN DE RADIO O TV SIN AUDITORIO, ESTACIÓN DE RADIO O TV CON AUDITORIO.',
      'TRANSPORTE': 'ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS, ESTACIONES DE TRANSPORTE INTERMODAL.',
      'SEGURIDAD Y DEFENSA': 'GARITAS, CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO, CENTRALES Y ESTACIONES DE POLICÍA Y ENCIERO DE VEHÍCULOS OFICIALES, ESTACIONES Y CENTRALES DE BOMBEROS, TRIBUNALES Y JUZGADOS, PUESTOS DE SOCORO O CENTRAL DE AMBULANCIAS.',
      'INFRAESTRUCTURA': 'TANQUES O DEPÓSITOS DE ALMACENAMIENTO DE AGUA, ESTACIONES O SUBESTACIONES ELÉCTRICAS, ESTACIONES DE BOMBEO Y CÁRCAMOS.',
      'INDUSTRIA EN GENERAL': 'PLANTA POTABILIZADORA DE AGUA.',
      'INSTALACIONES RELIGIOSAS': 'TEMPLOS Y LUGARES PARA EL CULTO, SEMINARIOS Y CONVENTOS.',
      'EQUIPAMIENTO': 'PUNTO DE CARGA ELÉCTRICA PARA VEHÍCULOS.',
      'AGROPECUARIO': 'VIVEROS E INVERNADEROS PARA PRODUCIÓN DE PLANTAS, VEGETALES, PASTOS Y ÁRBOLES FRUTALES; HUERTAS Y VIÑEDOS.',
    },
  },
  'EQP': {
    'Equipamiento Privado': {
      'EDUCACIÓN': 'GUARDERÍAS, JARDINES DE NIÑOS, PRESCOLAR, INSTANCIA INFANTIL Y CENTROS DE DESAROLO INFANTIL, ESCUELAS PRIMARIAS, SECUNDARIAS, TÉCNICAS Y TELESECUNDARIAS, PREPARATORIAS, VOCACIONALES, BACHILERATO TÉCNICOS, ESCUELAS DE CAPACITACIÓN, EDUCACIÓN TÉCNICOS, ESCUELAS DE CAPACITACIÓN, EDUCACIÓN SEMI-PRESENCIAL Y ACADEMIAS, POLITÉCNICOS, SISTEMAS TECNOLÓGICOS, UNIVERSIDADES, ESCUELAS NORMALES, CENTROS DE ESTUDIO DE POSTGRADO, CENTROS Y LABORATORIOS DE INVESTIGACIÓN, JARDINES BOTÁNICOS, PLANETARIOS, OBSERVATORIOS Y ACUARIOS, GALERÍAS DE ARTE, CENTROS DE EXPOSICIONES TEMPORALES Y MUSEOS, ARCHIVOS, CENTROS PROCESADORES DE INFORMACIÓN Y CENTROS DE INFORMACIÓN, BIBLIOTECAS Y HEMEROTECAS, LUDOTECAS.',
      'SALUD': 'CENTRO DE ACUATERAPIA.',
      'SERVICIOS Y ALIMENTOS PREPARADOS': 'SALA DE BELEZA, PELUQUERÍAS, ESTÉTICAS, BARBERÍA, LAVANDERÍAS, TINTORERÍAS Y PLANCHADURÍAS, SASTRERÍAS, TALERES DE COSTURA FAMILIAR, TALERES DE ROPA Y CALZADO, ESTUDIO Y LABORATORIO FOTOGRÁFICO, IMPRESIÓN DIGITAL Y TATUAJES.',
      'ENTRETENIMIENTO': 'AUDITORIOS, TEATROS, CINES, SALAS DE CONCIERTO O CINETECAS, CENTROS CULTURALES, TEATROS AL AIRE LIBRE Y FERIAS.',
      'RECREACIÓN Y DEPORTES': 'CANCHAS DEPORTIVAS, ALBERCAS, CENTROS DEPORTIVOS, PISTAS DE PATINAJE, PRÁCTICA DE GOLF, SQUASH Y GOTCHA, PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, SALAS DE GIMNASIA, GIMNASIO, ADIESTRAMIENTO FÍSICO, DANZA, YOGA Y ACTIVIDADES FÍSICAS, PLAZAS PÚBLICAS Y EXPLANADAS.',
      'ADMINISTRACIÓN': 'OFICINAS DE INSTITUCIONES DE ASISTENCIA.',
      'TRANSPORTE': 'ESTACIONAMIENTOS PRIVADOS O PÚBLICOS, ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS.',
      'SEGURIDAD Y DEFENSA': 'CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO.',
      'EQUIPAMIENTO': 'PUNTO DE CARGA ELÉCTRICA PARA VEHÍCULOS.',
      'AGROPECUARIO': 'VIVEROS E INVERNADEROS PARA PRODUCIÓN DE PLANTAS, VEGETALES, PASTOS Y ÁRBOLES FRUTALES; HUERTAS Y VIÑEDOS.',
    },
  },
  'EA': {
    'Espacio Abierto': {
      'EDUCACIÓN': 'JARDINES BOTÁNICOS, PLANETARIOS, OBSERVATORIOS Y ACUARIOS, GALERÍAS DE ARTE, CENTROS DE EXPOSICIONES TEMPORALES Y MUSEOS, LUDOTECAS.',
      'SERVICIOS Y ALIMENTOS PREPARADOS': 'SANITARIOS PÚBLICOS, REGADERAS, SAUNA Y VAPOR PÚBLICO.',
      'ENTRETENIMIENTO': 'CENTROS CULTURALES, TEATROS AL AIRE LIBRE Y FERIAS.',
      'RECREACIÓN Y DEPORTES': 'PARQUES PÚBLICOS Y SUS INSTALACIONES DEPORTIVAS Y RECREATIVAS, SALAS DE GIMNASIA, GIMNASIO, ADIESTRAMIENTO FÍSICO, DANZA, YOGA Y ACTIVIDADES FÍSICAS, PLAZAS PÚBLICAS Y EXPLANADAS.',
      'TRANSPORTE': 'ESTACIONAMIENTOS SUBTERANEOS PRIVADOS O PÚBLICOS.',
      'SEGURIDAD Y DEFENSA': 'CASETAS DE VIGILANCIA Y MÓDULOS DE SEGURIDAD PARA EL SERVICIO PÚBLICO.',
      'INFRAESTRUCTURA': 'CUERPOS DE AGUA, VASOS REGULADORES, BORDOS, POZOS, DIQUES, PRESAS Y REPRESAS.',
      'EQUIPAMIENTO': 'PUNTO DE CARGA ELÉCTRICA PARA VEHÍCULOS.',
      'AGROPECUARIO': 'VIVEROS E INVERNADEROS PARA PRODUCIÓN DE PLANTAS, VEGETALES, PASTOS Y ÁRBOLES FRUTALES; HUERTAS Y VIÑEDOS.',
    },
  },
};

function toSentenceCase(str) {
  if (!str) return str;
  const lower = str.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function buildCompatZmbtHtml(nomZonif) {
  const zonaData = COMPAT_USOS_ZMBT[nomZonif];
  if (!zonaData) return '';
  let html = '';
  let catIdx = 0;
  for (const [grupo, cats] of Object.entries(zonaData)) {
    html += `<div class="compat-grupo"><div class="compat-grupo-hdr">${toSentenceCase(grupo)}</div>`;
    for (const [cat, texto] of Object.entries(cats)) {
      const id = 'czb_' + (catIdx++);
      html += `<div class="compat-cat">
          <div class="compat-cat-hdr" onclick="toggleCompat('${id}', this)">
            <span>${toSentenceCase(cat)}</span><span class="compat-arrow">&#9658;</span>
          </div>
          <div class="compat-cat-body" id="${id}">${toSentenceCase(texto)}</div>
        </div>`;
    }
    html += '</div>';
  }
  return html;
}

function inyectarCompatBtnZmbt(nomZonif) {
  const cont = document.getElementById('panel-info');
  if (!cont || !nomZonif || !COMPAT_USOS_ZMBT[nomZonif]) return;
  if (cont.querySelector('.compat-btn-zmbt')) return;
  const wrapper = document.createElement('div');
  wrapper.className = 'compat-wrapper';
  wrapper.innerHTML = `
    <button class="compat-btn compat-btn-zmbt" onclick="toggleCompatPanelZmbt(this)">
      &#127968; Compatibilidad de Usos de Suelo &#9660;
    </button>
    <div class="compat-panel" style="display:none;padding:.2em .55em .5em;">
      ${buildCompatZmbtHtml(nomZonif)}
    </div>`;
  cont.appendChild(wrapper);
}

function toggleCompatPanelZmbt(btn) {
  const panel = btn.nextElementSibling;
  if (!panel) return;
  const open = panel.style.display === 'none';
  panel.style.display = open ? 'block' : 'none';
  btn.innerHTML = open
    ? '&#127968; Compatibilidad de Usos de Suelo &#9650;'
    : '&#127968; Compatibilidad de Usos de Suelo &#9660;';
}


const ZONIF_SIMB = {
  'CS-MAt': { hex: '#ffbebe', alpha: 0.8, label: 'CS-MAt - Comercial y de Servicios Densidad Muy Alta' },
  'HC-At':  { hex: '#fe5f29', alpha: 0.8, label: 'HC-At - Habitacional con Comercio Densidad Alta' },
  'HC-MdI': { hex: '#fe7823', alpha: 0.8, label: 'HC-MdI - Habitacional con Comercio Densidad Media Intensiva' },
  'HC-Md':  { hex: '#fe9629', alpha: 0.8, label: 'HC-Md - Habitacional con Comercio Densidad Media' },
  'HC-Bj':  { hex: '#feb96a', alpha: 0.8, label: 'HC-Bj - Habitacional con Comercio Densidad Baja' },
  'HC-Mn':  { hex: '#ffd9a1', alpha: 0.8, label: 'HC-Mn - Habitacional con Comercio Densidad Mínima' },
  'CS-At':  { hex: '#ff7c7c', alpha: 0.8, label: 'CS-At - Comercial y de Servicios Densidad Alta' },
  'CS-Md':  { hex: '#ffa0a0', alpha: 0.8, label: 'CS-Md - Comercial y de Servicios Densidad Media' },
  'HMM-At': { hex: '#ffa040', alpha: 0.8, label: 'HMM-At - Habitacional Mixto Medio Densidad Alta' },
  'HMM-Md': { hex: '#feb05a', alpha: 0.8, label: 'HMM-Md - Habitacional Mixto Medio Densidad Media' },
  'HM-Bj':  { hex: '#f5a27a', alpha: 0.8, label: 'HM-Bj - Habitacional Mixto Densidad Baja' },
  'HR':     { hex: '#ffe7d9', alpha: 0.8, label: 'HR - Habitacional Rural' },
  'H-MAt':  { hex: '#ebc800', alpha: 0.8, label: 'H-MAt - Habitacional Densidad Muy Alta' },
  'H-At':   { hex: '#ffcc00', alpha: 0.8, label: 'H-At - Habitacional Densidad Alta' },
  'H-MdI':  { hex: '#ffe329', alpha: 0.8, label: 'H-MdI - Habitacional Densidad Media Intensiva' },
  'H-Md':   { hex: '#ffed6b', alpha: 0.8, label: 'H-Md - Habitacional Densidad Media' },
  'H-Bj':   { hex: '#ffeda1', alpha: 0.8, label: 'H-Bj - Habitacional Densidad Baja' },
  'H-Mn':   { hex: '#ffffbe', alpha: 0.8, label: 'H-Mn - Habitacional Densidad Mínima' },
  'H-As':   { hex: '#ffffe6', alpha: 0.8, label: 'H-As - Habitacional Densidad Aislada' },
  'IL':     { hex: '#d0b3f6', alpha: 0.8, label: 'IL - Industria Ligera' },
  'IM':     { hex: '#9470c4', alpha: 0.8, label: 'IM - Industria Mediana' },
  'IP':     { hex: '#6a1ca3', alpha: 0.8, label: 'IP - Industria Pesada' },
  'E':      { hex: '#005ce6', alpha: 0.8, label: 'E - Equipamiento' },
  'EVA':    { hex: '#7eab55', alpha: 0.8, label: 'EVA - Espacios Verdes y Abiertos' },
  'CA':     { hex: '#d4e8c5', alpha: 0.8, label: 'CA - Conservación Agropecuaria' },
  'PE':     { hex: '#75ce94', alpha: 0.8, label: 'PE - Protección Ecológica' },
  'SR':     { hex: '#c8c8c8', alpha: 0.8, label: 'SR - Salvaguarda y Riesgo' },
  'PCCA':   { hex: '#69e8ff', alpha: 0.8, label: 'PCCA - Protección a Cauces y Cuerpos de Agua' },
  };
// ─── SIMBOLOGÍA ZONIFICACIÓN ZMBT (del QML QGIS) ───────────────
// Campo: NOM_ZONIF  |  alpha global: 0.8  |  borde: #6e6e6e
const ZMBT_SIMB = {
  'MA 4+2R': { hex: '#ff5261', alpha: 0.8, label: 'MA 4+2R' },
  'MB 4':    { hex: '#ff7882', alpha: 0.8, label: 'MB 4' },
  'MC 4':    { hex: '#ff9496', alpha: 0.8, label: 'MC 4' },
  'MZM 2':   { hex: '#ffbebe', alpha: 0.8, label: 'MZM 2' },
  'HMA 4':   { hex: '#ffe087', alpha: 0.8, label: 'HMA 4' },
  'HMB 3':   { hex: '#ffe087', alpha: 0.8, label: 'HMB 3' },
  'HMZM 2':  { hex: '#ffe087', alpha: 0.8, label: 'HMZM 2' },
  'HA 4':    { hex: '#ffffd6', alpha: 0.8, label: 'HA 4' },
  'HB 3':    { hex: '#ffffd6', alpha: 0.8, label: 'HB 3' },
  'HC 2+1R': { hex: '#ffffd6', alpha: 0.8, label: 'HC 2+1R' },
  'HD 2':    { hex: '#ffffd6', alpha: 0.8, label: 'HD 2' },
  'HZM 2':   { hex: '#ffffd6', alpha: 0.8, label: 'HZM 2' },
  'EQ':      { hex: '#9eaad7', alpha: 0.8, label: 'EQ' },
  'EQP':     { hex: '#9eaad7', alpha: 0.8, label: 'EQP' },
  'AV':      { hex: '#aaff00', alpha: 0.8, label: 'AV' },
  'EA':      { hex: '#cce07a', alpha: 0.8, label: 'EA' },
};

function getZmbtStyle(feature) {
  const val  = feature.properties?.['NOM_ZONIF'] || feature.properties?.['nom_zonif'] || '';
  const simb = ZMBT_SIMB[val];
  if (!simb) return { color: 'transparent', weight: 0, fillColor: 'transparent', fillOpacity: 0 };
  return { color: '#6e6e6e', weight: 0.8, fillColor: simb.hex, fillOpacity: simb.alpha };
}

function getZonifStyle(feature) {
  const val  = feature.properties?.['Uso de Suelo'] || '';
  const simb = ZONIF_SIMB[val];
  if (!simb) return { color: 'transparent', weight: 0, fillColor: 'transparent', fillOpacity: 0 };
  return { color: '#232323', weight: 0.8, fillColor: simb.hex, fillOpacity: simb.alpha };
}

function _esZMBT(tabla) {
  return tabla === 'zonificacion ppdu zmbt 2018';
}

function getStyleFn(tabla) {
  if (tabla === 'colonias')                return getColoniasStyle;
  if (tabla === 'condominios')             return getCondominiosStyle;
  if (tabla === 'delegaciones')            return getDelegacionesStyle;
  if (tabla === 'curvas de nivel')         return getCurvasStyle;
  if (tabla === 'escurrimientos')          return getEscurrimientosStyle;
  if (tabla === 'zonificacion')            return getZonifStyle;
  if (_esZMBT(tabla))                      return getZmbtStyle;
  if (tabla === 'predios')                 return getPrediosStyle;
  return () => ({ color: '#666', weight: 1, fillColor: '#aaa', fillOpacity: 0.3 });
}

function getRepColor(tabla, feature) {
  if (tabla === 'colonias')                return '#0000ff';
  if (tabla === 'condominios')             return '#e1238c';
  if (tabla === 'delegaciones')            return '#000000';
  if (tabla === 'escurrimientos')          return '#00ffe5';
  if (tabla === 'curvas de nivel')         return getCurvasColor(feature?.properties?.contour);
  if (tabla === 'zonificacion')            return ZONIF_SIMB[feature?.properties?.['Uso de Suelo']]?.hex || '#606060';
  if (_esZMBT(tabla))                      return ZMBT_SIMB[feature?.properties?.['NOM_ZONIF'] || feature?.properties?.['nom_zonif']]?.hex || '#606060';
  if (tabla === 'predios')                 return '#333333';
  return '#666';
}

// ─────────────────────────────────────────────────────────────
//  SUPABASE
// ─────────────────────────────────────────────────────────────
const supabaseUrl = 'https://paifotbupcpowwmgnxnh.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBhaWZvdGJ1cGNwb3d3bWdueG5oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxODU2NjQsImV4cCI6MjA5Mzc2MTY2NH0.5PutqzFT0tWZp7N8QSpLNkk9BRMV22WrNeBBQkO1oRs';

const HEADERS = {
  'apikey': supabaseKey,
  'Authorization': `Bearer ${supabaseKey}`,
  'Prefer': 'count=none'
};

// ─────────────────────────────────────────────────────────────
//  MAPA
// ─────────────────────────────────────────────────────────────
const basemaps = {
  'OpenStreetMap': L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap', maxZoom: 20 }),
  'Google Calles': L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',  { attribution: '© Google', maxZoom: 20 }),
  'Google Satélite': L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',{ attribution: '© Google', maxZoom: 20 }),
};

const map = L.map('map', { layers: [basemaps['OpenStreetMap']], preferCanvas: true })
              .setView([20.621521, -100.398520], 14);
// Pane dedicado para colonias — z-index mayor que canvas MapLibre (440-450) y zonificación
map.createPane('zonifPane');
map.getPane('zonifPane').style.zIndex = 430;
map.getPane('zonifPane').style.pointerEvents = 'auto';
map.createPane('coloniasPane');
map.getPane('coloniasPane').style.zIndex = 650;
map.getPane('coloniasPane').style.pointerEvents = 'auto';
map.createPane('delegacionesPane');
map.getPane('delegacionesPane').style.zIndex = 640;
map.getPane('delegacionesPane').style.pointerEvents = 'auto';
map.createPane('labelPane');
map.getPane('labelPane').style.zIndex = 660;
map.getPane('labelPane').style.pointerEvents = 'none';
L.control.layers(basemaps, {}, { position: 'topright', collapsed: false }).addTo(map);

// ─────────────────────────────────────────────────────────────
//  ESTADO
// ─────────────────────────────────────────────────────────────
const leafletLayers  = {};   // capas normales (ya cargadas completas)
const capasActivas   = {};   // booleano por tabla
let   prediosLayer   = null; // capa GeoJSON actual de predios
let   prediosTimer   = null; // debounce handle
let   prediosCargando = false;

function setStatus(msg, cls = '') {
  const el = document.getElementById('status-bar');
  el.textContent = msg;
  el.className = cls;
}

// ─────────────────────────────────────────────────────────────
//  PANEL
// ─────────────────────────────────────────────────────────────
function buildPanel() {
  const list = document.getElementById('layer-list');
  list.innerHTML = '';
  CAPAS.forEach((capa, i) => {
    let dotStyle;
    if      (capa.tabla === 'colonias')        dotStyle = 'background: transparent; border: 2.5px solid #0000ff;';
    else if (capa.tabla === 'condominios')     dotStyle = 'background: transparent; border: 2.5px solid #e1238c;';
    else if (capa.tabla === 'delegaciones')    dotStyle = 'background: transparent; border: 2.5px solid #000000;';
    else if (capa.tabla === 'curvas de nivel') dotStyle = 'background: linear-gradient(to right, #2b83ba, #9dd3a6, #ffedaa, #f99d59, #d7191c); width:30px; border:none;';
    else if (capa.tabla === 'escurrimientos')  dotStyle = 'background: #00ffe5; border: none;';
    else if (capa.tabla === 'zonificacion')               dotStyle = null;
    else if (capa.tabla === 'ZONIFICACION_PPDU-ZMBT')     dotStyle = null;
    else if (capa.tabla === 'predios')         dotStyle = 'background: transparent; border: 2px solid #000000;';

    const icono = (capa.tabla === 'zonificacion' || capa.tabla === 'ZONIFICACION_PPDU-ZMBT')
      ? `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0">
          <rect x="1" y="6" width="14" height="9" fill="#718096" rx="0.5"/>
          <rect x="3" y="3" width="10" height="12" fill="#4a5568" rx="0.5"/>
          <rect x="5" y="1" width="6" height="14" fill="#2d3748" rx="0.5"/>
          <rect x="5" y="8" width="2" height="3" fill="white" opacity="0.6"/>
          <rect x="9" y="8" width="2" height="3" fill="white" opacity="0.6"/>
          <rect x="7" y="11" width="2" height="4" fill="white" opacity="0.8"/>
         </svg>`
      : `<div class="dot" style="${dotStyle}"></div>`;

    const div = document.createElement('div');
    div.className = 'layer-item';
    div.innerHTML = `
      <input type="checkbox" id="chk_${i}" onchange="toggleCapa(${i}, this.checked)">
      ${icono}
      <label class="layer-label" for="chk_${i}" title="${capa.label}">${capa.label}</label>
      <span class="layer-st" id="st_${i}"></span>
    `;
    list.appendChild(div);
  });
}

// ─────────────────────────────────────────────────────────────
//  TOGGLE CAPA NORMAL (carga completa paginada en paralelo)
// ─────────────────────────────────────────────────────────────
async function toggleCapa(i, visible) {
  const capa = CAPAS[i];
  const stEl = document.getElementById(`st_${i}`);
  capasActivas[capa.tabla] = visible;

  // ── PREDIOS: Vector Tiles MVT ──
  if (capa.bbox) {
    return;
  }

  // ── ZONIFICACIÓN: Vector Tiles MVT ──
  if (capa.tabla === 'zonificacion') {
    if (!visible) {
      zonifMVT_off();
      stEl.textContent = '';
      toggleLeyendaZonif(false);
      setStatus('');
    } else {
      // Limpiar caché GeoJSON fallback para forzar recarga fresca desde Supabase
      delete leafletLayers['zonificacion'];
      await zonifMVT_on(stEl);
    }
    return;
  }

  // ── OTRAS CAPAS ──
  if (!visible) {
    if (leafletLayers[capa.tabla]) map.removeLayer(leafletLayers[capa.tabla]);
    stEl.textContent = '';
    if (capa.tabla === 'colonias')     _mlZColoniasOff();
    if (capa.tabla === 'delegaciones') _mlZDelegacionesOff();
    if (capa.tabla === 'zonificacion') toggleLeyendaZonif(false);
    if (_esZMBT(capa.tabla))           { toggleLeyendaZmbt(false); _mlZmbtOff(); }
    setStatus('');
    return;
  }

  // Ya está en caché → solo mostrar
  if (leafletLayers[capa.tabla]) {
    leafletLayers[capa.tabla].addTo(map);
    stEl.textContent = '✓';
    if (capa.tabla === 'colonias')                  _mlZColoniasOn();
    if (capa.tabla === 'delegaciones')              { _mlZInit(); _mlZDelegacionesOn(); }
    if (capa.tabla === 'zonificacion')              toggleLeyendaZonif(true);
    if (_esZMBT(capa.tabla)) {
      toggleLeyendaZmbt(true);
      _mlZInit();
      const zmbtFeats = [];
      leafletLayers[capa.tabla].eachLayer(l => { if(l.feature) zmbtFeats.push(l.feature); });
      _mlZmbtOn(zmbtFeats);
    }
    return;
  }

  stEl.textContent = '…';
  setStatus(`⏳ Cargando ${capa.label}…`);

  try {
    // Tablas con espacios en el nombre usan RPC get_<nombre_con_guiones_bajos>
    // Las demás se acceden directamente por REST
    const usaRPC = capa.tabla.includes(' ');
    const fnRPC  = 'get_' + capa.tabla.replace(/ /g, '_');

    // Obtener total
    let total = 0;
    if (!usaRPC) {
      const countRes = await fetch(
        `${supabaseUrl}/rest/v1/${encodeURIComponent(capa.tabla)}?select=*&limit=1`,
        { headers: { ...HEADERS, 'Prefer': 'count=exact' } }
      );
      if (!countRes.ok) {
        const eb = await countRes.json().catch(() => ({}));
        throw new Error(`HTTP ${countRes.status}: ${eb.message || eb.hint || JSON.stringify(eb)}`);
      }
      total = parseInt(countRes.headers.get('content-range')?.split('/')[1] || '0', 10);
    } else {
      total = 999999;
    }

    let allFeatures = [];
    let offset = 0;

    while (offset < total) {
      setStatus(`⏳ Cargando ${capa.label}… ${allFeatures.length.toLocaleString()}`);
      let res;
      if (usaRPC) {
        res = await fetch(
          `${supabaseUrl}/rest/v1/rpc/${fnRPC}`,
          { method: 'POST', headers: { ...HEADERS, 'Content-Type': 'application/json' },
            body: JSON.stringify({ p_limit: PAGE_SIZE, p_offset: offset }) }
        );
      } else {
        res = await fetch(
          `${supabaseUrl}/rest/v1/${encodeURIComponent(capa.tabla)}?select=*&limit=${PAGE_SIZE}&offset=${offset}`,
          { headers: { ...HEADERS, 'Accept': 'application/geo+json' } }
        );
      }
      if (!res.ok) {
        const eb = await res.json().catch(() => ({}));
        throw new Error(`HTTP ${res.status}: ${eb.message || eb.hint || eb.code || JSON.stringify(eb)}`);
      }
      const payload = await res.json();

      if (payload && payload.type === 'FeatureCollection') {
        for (const feat of (payload.features || [])) {
          if (!feat.geometry) continue;
          allFeatures.push(feat);
        }
        if ((payload.features || []).length < PAGE_SIZE) break;
        offset += (payload.features || []).length;
        continue;
      }

      const rows = Array.isArray(payload) ? payload : [];
      if (!rows.length) break;
      for (const row of rows) {
        // Soportar múltiples nombres de columna geométrica
        let geometry = row.geom || row.geometry || row.wkb_geometry || row.the_geom;
        if (!geometry) continue;
        if (typeof geometry === 'string') {
          try { geometry = JSON.parse(geometry); } catch(e) { continue; }
        }
        if (!geometry || !geometry.type || !geometry.coordinates) continue;
        const props = { ...row };
        delete props.geom; delete props.geometry;
        delete props.wkb_geometry; delete props.the_geom;
        allFeatures.push({ type: 'Feature', geometry, properties: props });
      }
      offset += rows.length;
    }

    const layer = buildGeoJSONLayer(capa, allFeatures);
    leafletLayers[capa.tabla] = layer;
    layer.addTo(map);
    if (capa.tabla === 'colonias') {
      indexarColonias(layer);
      _mlZColoniasOn(allFeatures);
    }
    if (capa.tabla === 'delegaciones') {
      _mlZInit();
      _mlZDelegacionesOn(allFeatures);
    }
    if (capa.tabla === 'zonificacion')               { construirLeyendaZonif(); toggleLeyendaZonif(true); }
    if (_esZMBT(capa.tabla)) {
      construirLeyendaZmbt();
      toggleLeyendaZmbt(true);
      _mlZInit();
      _mlZmbtOn(allFeatures);
    }

    stEl.textContent = '✓';
    setStatus(`✅ "${capa.label}" — ${allFeatures.length.toLocaleString()} elementos`, 'success');
  } catch (e) {
    stEl.textContent = '✗';
    setStatus(`❌ Error al cargar "${capa.label}": ${e.message}`, 'error');
    document.getElementById(`chk_${CAPAS.indexOf(capa)}`).checked = false;
  }
}

// ─────────────────────────────────────────────────────────────
//  PREDIOS — VECTOR TILES MVT
// ─

// ─────────────────────────────────────────────────────────────
//  ZONIFICACIÓN — VECTOR TILES MVT
// ─────────────────────────────────────────────────────────────
let _mlZ=null, _mlZR=false;

function _mlZInit(){
  if(_mlZ) return;
  _mlZ = new maplibregl.Map({
    container: 'ml-zonif',
    style: { version:8, sources:{}, layers:[] },
    center: [map.getCenter().lng, map.getCenter().lat],
    zoom: map.getZoom()-1,
    interactive: false,
    attributionControl: false,
    fadeDuration: 0
  });
  const sync = () => {
    if(!_mlZ) return;
    const ct = map.getCenter();
    _mlZ.jumpTo({ center:[ct.lng,ct.lat], zoom:map.getZoom()-1, bearing:0, pitch:0 });
  };
  map.on('move', sync);
  map.on('zoom', sync);
  map.on('resize', ()=>{ if(_mlZ){ _mlZ.resize(); sync(); } });
}

function _zonifColorExpr(){
  const expr = ['match', ['get', 'Uso de Suelo']];
  for(const [val, simb] of Object.entries(ZONIF_SIMB)){
    if(val === '') continue;
    expr.push(val, simb.hex);
  }
  expr.push('#000000'); // fallback (no se ve: fill-opacity será 0 para estos casos)
  return expr;
}

function _zonifOpacityExpr(){
  const expr = ['match', ['get', 'Uso de Suelo']];
  for(const [val, simb] of Object.entries(ZONIF_SIMB)){
    if(val === '') continue;
    expr.push(val, simb.alpha ?? 0.8);
  }
  expr.push(0); // sin clasificación de uso de suelo → invisible (sin relleno gris)
  return expr;
}

async function zonifMVT_on(stEl){
  stEl.textContent = '…';
  setStatus('⏳ Conectando Vector Tiles Zonificación…');
  try {
    const t = await fetch(supabaseUrl + '/rest/v1/rpc/zonificacion_mvt', {
      method: 'POST',
      headers: { 'apikey': supabaseKey, 'Authorization': 'Bearer ' + supabaseKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ z:10, x:215, y:456 })
    });
    if(!t.ok) throw new Error('HTTP ' + t.status + ': ' + await t.text());
  } catch(e) {
    console.warn('zonificacion_mvt no disponible, usando GeoJSON:', e.message);
    await _zonifGeoJSON_on(stEl);
    return;
  }
  _mlZInit();
  if(!_mlZR){
    maplibregl.addProtocol('supatile-zonif', async(params, abort) => {
      const [tz,tx,ty] = params.url.replace('supatile-zonif://','').split('/');
      const r = await fetch(supabaseUrl + '/rest/v1/rpc/zonificacion_mvt', {
        method: 'POST',
        headers: { 'apikey': supabaseKey, 'Authorization': 'Bearer ' + supabaseKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ z:+tz, x:+tx, y:+ty }),
        signal: abort.signal
      });
      if(!r.ok) throw new Error('HTTP ' + r.status);
      const txt = await r.text();
      const hex = txt.replace(/^"|"$/g,'').replace(/^\\\\x/,'').replace(/^\\x/,'');
      const buf = new Uint8Array(hex.length/2);
      for(let i=0; i<buf.length; i++) buf[i] = parseInt(hex.substr(i*2,2),16);
      return { data: buf.buffer };
    });
    _mlZR = true;
  }
  const go = () => {
    if(_mlZ.getSource('zonif')){
      if(_mlZ.getLayer('zonif-sel-line')) _mlZ.removeLayer('zonif-sel-line');
      if(_mlZ.getLayer('zonif-sel-fill')) _mlZ.removeLayer('zonif-sel-fill');
      if(_mlZ.getLayer('zonif-line'))     _mlZ.removeLayer('zonif-line');
      if(_mlZ.getLayer('zonif-fill'))     _mlZ.removeLayer('zonif-fill');
      _mlZ.removeSource('zonif');
    }
    _mlZ.addSource('zonif', {
      type: 'vector',
      tiles: ['supatile-zonif://{z}/{x}/{y}'],
      minzoom: 0, maxzoom: 22
    });
    _mlZ.addLayer({
      id: 'zonif-fill', type: 'fill',
      source: 'zonif', 'source-layer': 'zonificacion',
      paint: { 'fill-color': _zonifColorExpr(), 'fill-opacity': _zonifOpacityExpr() }
    });
    _mlZ.addLayer({
      id: 'zonif-line', type: 'line',
      source: 'zonif', 'source-layer': 'zonificacion',
      paint: { 'line-color': '#232323', 'line-width': 0.8, 'line-opacity': 0.9 }
    });
    _mlZ.addLayer({
      id: 'zonif-sel-fill', type: 'fill',
      source: 'zonif', 'source-layer': 'zonificacion',
      filter: ['==', 'gid', -1],
      paint: { 'fill-color': '#00e5ff', 'fill-opacity': 0.30 }
    });
    _mlZ.addLayer({
      id: 'zonif-sel-line', type: 'line',
      source: 'zonif', 'source-layer': 'zonificacion',
      filter: ['==', 'gid', -1],
      paint: { 'line-color': '#00e5ff', 'line-width': 3.5, 'line-opacity': 1 }
    });
    map.on('mousemove', function _zonifMove(e) {
      if (!capasActivas['zonificacion']) return;
      map.getContainer().style.cursor = 'pointer';
    });
    map.on('mouseout', function _zonifOut() {
      if (!capasActivas['zonificacion']) return;
      map.getContainer().style.cursor = '';
    });
    // El handler de click global está registrado al inicio (buildPanel)
    construirLeyendaZonif();
    toggleLeyendaZonif(true);
    stEl.textContent = '✓';
    setStatus('✅ Zonificación — Vector Tiles activos', 'success');
    // Si colonias ya estaba activa, pintarla encima en MapLibre
    if (capasActivas['colonias'] && leafletLayers['colonias']) {
      const feats = [];
      leafletLayers['colonias'].eachLayer(l => { if(l.feature) feats.push(l.feature); });
      _mlZColoniasOn(feats);
    }
    // Si delegaciones ya estaba activa, repintarla encima en MapLibre
    if (capasActivas['delegaciones'] && leafletLayers['delegaciones']) {
      const feats = [];
      leafletLayers['delegaciones'].eachLayer(l => { if(l.feature) feats.push(l.feature); });
      _mlZDelegacionesOn(feats);
    }
  };
  if(_mlZ.isStyleLoaded()) go(); else _mlZ.once('load', go);
}

async function _zonifGeoJSON_on(stEl){
  setStatus('⏳ Cargando Zonificación (GeoJSON)…');
  if(leafletLayers['zonificacion']){
    leafletLayers['zonificacion'].addTo(map);
    stEl.textContent='✓'; construirLeyendaZonif(); toggleLeyendaZonif(true); return;
  }
  try {
    let allFeatures=[], offset=0;
    while(true){
      setStatus(`⏳ Cargando Zonificación… ${allFeatures.length.toLocaleString()}`);
      const res = await fetch(`${supabaseUrl}/rest/v1/rpc/get_zonificacion`,{
        method:'POST', headers:{...HEADERS,'Content-Type':'application/json'},
        body: JSON.stringify({ p_limit: PAGE_SIZE, p_offset: offset })
      });
      if(!res.ok) throw new Error('HTTP '+res.status);
      const rows = await res.json();
      if(!Array.isArray(rows)||rows.length===0) break;
      for(const row of rows){
        if(!row.geom) continue;
        let geometry=row.geom;
        if(typeof geometry==='string'){ try{ geometry=JSON.parse(geometry); }catch(e){ continue; } }
        const props={...row}; delete props.geom;
        allFeatures.push({type:'Feature',geometry,properties:props});
      }
      offset+=rows.length;
      if(rows.length<PAGE_SIZE) break;
    }
    const capa=CAPAS.find(c=>c.tabla==='zonificacion');
    const layer=buildGeoJSONLayer(capa,allFeatures);
    leafletLayers['zonificacion']=layer; layer.addTo(map);
    construirLeyendaZonif(); toggleLeyendaZonif(true);
    stEl.textContent='✓';
    setStatus(`✅ Zonificación — ${allFeatures.length.toLocaleString()} elementos`,'success');
  } catch(e) {
    stEl.textContent='✗'; setStatus('❌ Error Zonificación: '+e.message,'error');
    const i=CAPAS.findIndex(c=>c.tabla==='zonificacion');
    document.getElementById('chk_'+i).checked=false;
    capasActivas['zonificacion']=false;
  }
}

// ── Algoritmo polylabel (compartido por colonias y delegaciones) ──
// Encuentra el polo de inaccesibilidad (punto más alejado de todos los
// bordes) — centro visual real del polígono
function polylabel(rings, precision) {
  precision = precision || 1e-6;
  let minX=Infinity, minY=Infinity, maxX=-Infinity, maxY=-Infinity;
  for (const [x,y] of rings[0]) {
    if (x<minX) minX=x; if (x>maxX) maxX=x;
    if (y<minY) minY=y; if (y>maxY) maxY=y;
  }
  const w=maxX-minX, h=maxY-minY;
  const cellSize=Math.max(w,h)/2 || 1;
  let best=_plCell([(minX+maxX)/2,(minY+maxY)/2], 0, rings);
  const queue=[];
  function enqueue(x,y,s){
    const c=_plCell([x,y],s,rings);
    if(c.d>0) queue.push(c);
  }
  for(let x=minX;x<maxX;x+=cellSize)
    for(let y=minY;y<maxY;y+=cellSize)
      enqueue(x+cellSize/2,y+cellSize/2,cellSize/2);
  queue.sort((a,b)=>b.max-a.max);
  while(queue.length){
    const c=queue.shift();
    if(c.d>best.d) best=c;
    if(c.max-best.d<=precision) continue;
    const h2=c.h/2;
    enqueue(c.p[0]-h2,c.p[1]-h2,h2);
    enqueue(c.p[0]+h2,c.p[1]-h2,h2);
    enqueue(c.p[0]-h2,c.p[1]+h2,h2);
    enqueue(c.p[0]+h2,c.p[1]+h2,h2);
  }
  return best.p;
}
function _plCell(p,h,rings){
  let d=Infinity;
  for(const ring of rings){
    for(let i=0,len=ring.length,j=len-1;i<len;j=i++){
      const a=ring[i],b=ring[j];
      const dx=b[0]-a[0],dy=b[1]-a[1];
      const t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)||0;
      const cx=a[0]+Math.max(0,Math.min(1,t))*dx;
      const cy=a[1]+Math.max(0,Math.min(1,t))*dy;
      const dist=Math.sqrt((p[0]-cx)**2+(p[1]-cy)**2);
      if(dist<d) d=dist;
    }
  }
  // signo negativo si el punto está fuera del polígono
  const inside=_plInside(p,rings[0]);
  d=inside?d:-d;
  return {p,d,h,max:d+h*Math.SQRT2};
}
function _plInside(p,ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const xi=ring[i][0],yi=ring[i][1],xj=ring[j][0],yj=ring[j][1];
    if(((yi>p[1])!==(yj>p[1]))&&(p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi))
      inside=!inside;
  }
  return inside;
}

let _mlZColoniasFeats = null;
let _coloniasLabelLayer = null;
let _coloniasLabelFeats = null;  // centroides pre-calculados

function _mlZColoniasOn(feats) {
  if (feats) _mlZColoniasFeats = feats;
  if (!_mlZ || !_mlZColoniasFeats) return;
  const apply = () => {
    if (_mlZ.getLayer('colonias-label')) _mlZ.removeLayer('colonias-label');
    if (_mlZ.getLayer('colonias-sel'))   _mlZ.removeLayer('colonias-sel');
    if (_mlZ.getLayer('colonias-line'))  _mlZ.removeLayer('colonias-line');
    if (_mlZ.getSource('colonias-src'))  _mlZ.removeSource('colonias-src');
    _mlZ.addSource('colonias-src', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: _mlZColoniasFeats }
    });
    _mlZ.addLayer({
      id: 'colonias-line', type: 'line',
      source: 'colonias-src',
      paint: { 'line-color': '#0000ff', 'line-width': 2.5, 'line-opacity': 1 }
    });
    _mlZ.addLayer({
      id: 'colonias-sel', type: 'line',
      source: 'colonias-src',
      filter: ['==', 'gid', -1],
      paint: { 'line-color': '#00e5ff', 'line-width': 5, 'line-opacity': 1 }
    });
  };
  if (_mlZ.isStyleLoaded()) apply(); else _mlZ.once('load', apply);

  // ── Canvas label layer — tipo tileset: solo dibuja etiquetas visibles ──
  if (_coloniasLabelLayer) { map.removeLayer(_coloniasLabelLayer); _coloniasLabelLayer = null; }


  // (polylabel ahora está definido a nivel global, compartido con delegaciones)

  // Pre-calcular centroides visuales una sola vez
  if (!_coloniasLabelFeats) {
    _coloniasLabelFeats = [];
    for (const f of _mlZColoniasFeats) {
      const nombre = f.properties?.Nombre || f.properties?.NOMBRE || f.properties?.nomcolley || f.properties?.NOMCOLLEY || f.properties?.nom_colley || '';
      if (!nombre) continue;
      // Para MultiPolygon: usar el anillo del polígono más grande
      let rings;
      if (f.geometry?.type === 'Polygon') {
        rings = f.geometry.coordinates;
      } else if (f.geometry?.type === 'MultiPolygon') {
        rings = f.geometry.coordinates.reduce((best, poly) =>
          poly[0].length > best[0].length ? poly : best
        );
      } else continue;
      if (!rings?.length) continue;
      const [lng, lat] = polylabel(rings, 1e-4);
      _coloniasLabelFeats.push({
        latlng: L.latLng(lat, lng),
        nombre,
      });
    }
  }

  // Layer Canvas personalizado
  const ColoniasLabels = L.Layer.extend({
    onAdd(map) {
      this._map = map;
      // Canvas directo en #map (fuera del stacking context de Leaflet)
      // con z-index mayor que #ml-zonif (440) para aparecer siempre encima
      this._canvas = document.createElement('canvas');
      this._canvas.style.cssText = 'position:absolute;top:0;left:0;pointer-events:none;z-index:500;';
      document.getElementById('map').appendChild(this._canvas);
      map.on('move zoom resize', this._draw, this);
      this._draw();
    },
    onRemove(map) {
      map.off('move zoom resize', this._draw, this);
      if (this._canvas?.parentNode) this._canvas.parentNode.removeChild(this._canvas);
    },
    _draw() {
      if (!this._map || !this._canvas) return;
      const size   = this._map.getSize();
      const zoom   = this._map.getZoom();
      // Solo mostrar etiquetas a partir de zoom 15
      this._canvas.width  = size.x;
      this._canvas.height = size.y;
      const ctx = this._canvas.getContext('2d');
      ctx.clearRect(0, 0, size.x, size.y);
      if (zoom < 15) return;

      const bounds  = this._map.getBounds().pad(0.1);
      const fontSize = Math.max(6, Math.min(8, Math.round(zoom * 0.45)));
      ctx.font         = `bold ${fontSize}px Arial, sans-serif`;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';

      for (const { latlng, nombre } of _coloniasLabelFeats) {
        if (!bounds.contains(latlng)) continue;
        const pt    = this._map.latLngToContainerPoint(latlng);
        const words = nombre.split(/\s+/);
        // Siempre intentar 3 renglones si hay suficientes palabras
        // 1 palabra → 1 renglón, 2 palabras → 2 renglones, 3+ → 3 renglones
        let lines;
        const MAX = 3;
        const n = Math.min(words.length, MAX);
        if (n <= 1) {
          lines = words;
        } else {
          // Distribuir palabras en n grupos lo más iguales posible
          lines = [];
          const perLine = Math.ceil(words.length / n);
          for (let i = 0; i < words.length; i += perLine)
            lines.push(words.slice(i, i + perLine).join(' '));
          lines = lines.slice(0, MAX);
        }
        const lineH  = fontSize * 1.3;
        const totalH = lines.length * lineH;
        const y0     = pt.y - totalH / 2 + lineH / 2;

        lines.forEach((line, i) => {
          const y = y0 + i * lineH;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth   = 3;
          ctx.lineJoin    = 'round';
          ctx.strokeText(line, pt.x, y);
          ctx.fillStyle = '#0000cc';
          ctx.fillText(line, pt.x, y);
        });
      }
    }
  });

  _coloniasLabelLayer = new ColoniasLabels();
  _coloniasLabelLayer.addTo(map);
}

function _mlZColoniasOff() {
  if (!_mlZ) return;
  if (_mlZ.getLayer('colonias-sel'))  _mlZ.removeLayer('colonias-sel');
  if (_mlZ.getLayer('colonias-line')) _mlZ.removeLayer('colonias-line');
  if (_mlZ.getSource('colonias-src')) _mlZ.removeSource('colonias-src');
  if (_coloniasLabelLayer) { map.removeLayer(_coloniasLabelLayer); _coloniasLabelLayer = null; }
}

let _mlZDelegacionesFeats = null;
let _delegacionesLabelLayer = null;
let _delegacionesLabelFeats = null;

function _mlZDelegacionesOn(feats) {
  if (feats) _mlZDelegacionesFeats = feats;
  if (!_mlZ || !_mlZDelegacionesFeats) return;
  const apply = () => {
    if (_mlZ.getLayer('delegaciones-label')) _mlZ.removeLayer('delegaciones-label');
    if (_mlZ.getLayer('delegaciones-sel'))   _mlZ.removeLayer('delegaciones-sel');
    if (_mlZ.getLayer('delegaciones-line'))  _mlZ.removeLayer('delegaciones-line');
    if (_mlZ.getSource('delegaciones-src'))  _mlZ.removeSource('delegaciones-src');
    _mlZ.addSource('delegaciones-src', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: _mlZDelegacionesFeats }
    });
    _mlZ.addLayer({
      id: 'delegaciones-line', type: 'line',
      source: 'delegaciones-src',
      paint: { 'line-color': '#000000', 'line-width': 3, 'line-opacity': 1 }
    });
    _mlZ.addLayer({
      id: 'delegaciones-sel', type: 'line',
      source: 'delegaciones-src',
      filter: ['==', 'gid', -1],
      paint: { 'line-color': '#00e5ff', 'line-width': 5, 'line-opacity': 1 }
    });
  };
  if (_mlZ.isStyleLoaded()) apply(); else _mlZ.once('load', apply);

  // Canvas label layer para delegaciones
  if (_delegacionesLabelLayer) { map.removeLayer(_delegacionesLabelLayer); _delegacionesLabelLayer = null; }

  if (!_delegacionesLabelFeats) {
    _delegacionesLabelFeats = [];
    for (const f of _mlZDelegacionesFeats) {
      // Prioridad: campo "delegacion" / "DELEGACION"
      const nombre = f.properties?.delegacion || f.properties?.DELEGACION || f.properties?.Delegacion ||
                     f.properties?.nombre || f.properties?.Nombre || f.properties?.NOMBRE ||
                     f.properties?.name   || f.properties?.NAME   ||
                     Object.values(f.properties || {}).find(v => typeof v === 'string' && v.length > 1) || '';
      if (!nombre) continue;
      let rings;
      if (f.geometry?.type === 'Polygon') {
        rings = f.geometry.coordinates;
      } else if (f.geometry?.type === 'MultiPolygon') {
        rings = f.geometry.coordinates.reduce((best, poly) =>
          poly[0].length > best[0].length ? poly : best
        );
      } else continue;
      if (!rings?.length) continue;
      // Polylabel: centro visual real del polígono (igual que colonias)
      const [lng, lat] = polylabel(rings, 1e-4);
      _delegacionesLabelFeats.push({ latlng: L.latLng(lat, lng), nombre });
    }
  }

  const DelegacionesLabels = L.Layer.extend({
    onAdd(map) {
      this._map = map;
      this._canvas = document.createElement('canvas');
      this._canvas.style.cssText = 'position:absolute;top:0;left:0;pointer-events:none;z-index:498;';
      document.getElementById('map').appendChild(this._canvas);
      map.on('move zoom resize', this._draw, this);
      this._draw();
    },
    onRemove(map) {
      map.off('move zoom resize', this._draw, this);
      if (this._canvas?.parentNode) this._canvas.parentNode.removeChild(this._canvas);
    },
    _draw() {
      if (!this._map || !this._canvas) return;
      const size = this._map.getSize();
      const zoom = this._map.getZoom();
      this._canvas.width  = size.x;
      this._canvas.height = size.y;
      const ctx = this._canvas.getContext('2d');
      ctx.clearRect(0, 0, size.x, size.y);
      if (zoom < 10) return;
      const bounds   = this._map.getBounds().pad(0.1);
      const fontSize = Math.max(9, Math.min(14, Math.round(zoom * 0.7)));
      ctx.font         = `bold ${fontSize}px Arial, sans-serif`;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      for (const { latlng, nombre } of _delegacionesLabelFeats) {
        if (!bounds.contains(latlng)) continue;
        const pt    = this._map.latLngToContainerPoint(latlng);
        const words = nombre.split(/\s+/);
        let lines;
        const n = Math.min(words.length, 3);
        if (n <= 1) {
          lines = words;
        } else {
          lines = [];
          const perLine = Math.ceil(words.length / n);
          for (let i = 0; i < words.length; i += perLine)
            lines.push(words.slice(i, i + perLine).join(' '));
          lines = lines.slice(0, 3);
        }
        const lineH  = fontSize * 1.3;
        const totalH = lines.length * lineH;
        const y0     = pt.y - totalH / 2 + lineH / 2;
        lines.forEach((line, i) => {
          const y = y0 + i * lineH;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth   = 4;
          ctx.lineJoin    = 'round';
          ctx.strokeText(line, pt.x, y);
          ctx.fillStyle = '#000000';
          ctx.fillText(line, pt.x, y);
        });
      }
    }
  });

  _delegacionesLabelLayer = new DelegacionesLabels();
  _delegacionesLabelLayer.addTo(map);
}

function _mlZDelegacionesOff() {
  if (!_mlZ) return;
  if (_mlZ.getLayer('delegaciones-sel'))  _mlZ.removeLayer('delegaciones-sel');
  if (_mlZ.getLayer('delegaciones-line')) _mlZ.removeLayer('delegaciones-line');
  if (_mlZ.getSource('delegaciones-src')) _mlZ.removeSource('delegaciones-src');
  if (_delegacionesLabelLayer) { map.removeLayer(_delegacionesLabelLayer); _delegacionesLabelLayer = null; }
}

// ─────────────────────────────────────────────────────────────
//  ZMBT — capas de selección en MapLibre (idéntico a zonificación)
// ─────────────────────────────────────────────────────────────
let _mlZmbtFeats = null;

function _mlZmbtOn(feats) {
  if (feats) _mlZmbtFeats = feats;
  if (!_mlZ || !_mlZmbtFeats) return;
  const apply = () => {
    if (_mlZ.getLayer('zmbt-sel-fill')) _mlZ.removeLayer('zmbt-sel-fill');
    if (_mlZ.getLayer('zmbt-sel-line')) _mlZ.removeLayer('zmbt-sel-line');
    if (_mlZ.getSource('zmbt-src'))     _mlZ.removeSource('zmbt-src');
    _mlZ.addSource('zmbt-src', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: _mlZmbtFeats }
    });
    // Relleno de selección — igual que zonif-sel-fill
    _mlZ.addLayer({
      id: 'zmbt-sel-fill', type: 'fill',
      source: 'zmbt-src',
      filter: ['==', 'gid', -1],
      paint: { 'fill-color': '#00e5ff', 'fill-opacity': 0.30 }
    });
    // Contorno de selección — igual que zonif-sel-line
    _mlZ.addLayer({
      id: 'zmbt-sel-line', type: 'line',
      source: 'zmbt-src',
      filter: ['==', 'gid', -1],
      paint: { 'line-color': '#00e5ff', 'line-width': 3.5, 'line-opacity': 1 }
    });
  };
  if (_mlZ.isStyleLoaded()) apply(); else _mlZ.once('load', apply);
}

function _mlZmbtOff() {
  if (!_mlZ) return;
  if (_mlZ.getLayer('zmbt-sel-fill')) _mlZ.removeLayer('zmbt-sel-fill');
  if (_mlZ.getLayer('zmbt-sel-line')) _mlZ.removeLayer('zmbt-sel-line');
  if (_mlZ.getSource('zmbt-src'))     _mlZ.removeSource('zmbt-src');
}

  function zonifMVT_off(){
  if(_mlZ){
    if(_mlZ.getLayer('zonif-fill')) _mlZ.removeLayer('zonif-fill');
    if(_mlZ.getLayer('zonif-line')) _mlZ.removeLayer('zonif-line');
    if(_mlZ.getLayer('zonif-sel-fill')) _mlZ.removeLayer('zonif-sel-fill');
    if(_mlZ.getLayer('zonif-sel-line')) _mlZ.removeLayer('zonif-sel-line');
    if(_mlZ.getSource('zonif'))     _mlZ.removeSource('zonif');
  }
  if(leafletLayers['zonificacion']) map.removeLayer(leafletLayers['zonificacion']);
  toggleLeyendaZonif(false);
}

//  CONSTRUIR CAPA GEOJSON (compartido)
// ─────────────────────────────────────────────────────────────
function buildGeoJSONLayer(capa, allFeatures) {
  const styleFn = getStyleFn(capa.tabla);
  const opts = {
    style: styleFn,
    // preferCanvas ya activado en el mapa → más rápido para muchos polígonos
  };
  if (capa.tabla === 'colonias')     opts.pane = 'coloniasPane';     // z-index 650
  if (capa.tabla === 'delegaciones') opts.pane = 'delegacionesPane'; // z-index 640
  if (capa.tabla === 'zonificacion') opts.pane = 'zonifPane';        // z-index 430
  if (_esZMBT(capa.tabla))           opts.pane = 'zonifPane';        // z-index 430
  return L.geoJSON({ type: 'FeatureCollection', features: allFeatures }, {
    ...opts,
    onEachFeature(feature, lyr) {
      // Popup solo al hacer click (NO hover) — evita 370k listeners
      lyr.on('mouseover', function() { map.getContainer().style.cursor = 'pointer'; });
      lyr.on('mouseout',  function() { map.getContainer().style.cursor = ''; });
      lyr.on('click', function(e) {
        if (capa.tipo === 'polygon') {
          if (window._selLyr && window._selStyle) {
            try { window._selLyr.setStyle(window._selStyle); } catch(_) {}
          }
          window._selLyr   = lyr;
          window._selStyle = getStyleFn(capa.tabla)(feature);
          // colonias y ZMBT: el highlight lo gestiona el handler global map.on('click')
          if (capa.tabla !== 'colonias' && !_esZMBT(capa.tabla)) {
            lyr.setStyle({ color:'#00e5ff', weight:4, opacity:1, fillColor:'#00e5ff', fillOpacity:0.25 });
            if (lyr.redraw) lyr.redraw();
          }
        }
        // El popup lo maneja el handler combinado en map.on('click')
        // Solo detenemos propagación para capas que no sean colonias ni ZMBT
        if (capa.tabla !== 'colonias' && !_esZMBT(capa.tabla)) L.DomEvent.stopPropagation(e);
      });
    }
  });
}

// ─────────────────────────────────────────────────────────────
//  INDICADOR DE ZOOM
// ─────────────────────────────────────────────────────────────
function actualizarZoomIndicador() {
  const z   = map.getZoom();
  const el  = document.getElementById('zoom-indicator');
  const val = document.getElementById('zoom-value');
  val.textContent = `Z ${z}`;
  el.className = '';
}

// ─────────────────────────────────────────────────────────────
//  EVENTOS DEL MAPA — recarga predios al mover/zoom
// ─────────────────────────────────────────────────────────────
map.on('moveend zoomend', actualizarZoomIndicador);

// ─────────────────────────────────────────────────────────────
//  LEYENDA ZONIFICACIÓN
// ─────────────────────────────────────────────────────────────
function construirLeyendaZonif() {
  const body = document.getElementById('leyenda-body');
  if (body.querySelector('.leyenda-item')) return;
  for (const [val, simb] of Object.entries(ZONIF_SIMB)) {
    if (val === '') continue;
    const item = document.createElement('div');
    item.className = 'leyenda-item';
    item.innerHTML = `
      <div class="leyenda-swatch" style="background:${simb.hex};"></div>
      <span class="leyenda-text">${simb.label || val}</span>`;
    body.appendChild(item);
  }
}

let leyendaBodyVisible = true;

function toggleLeyendaZonif(visible) {
  document.getElementById('leyenda-zonif').style.display = visible ? 'block' : 'none';
}

function toggleLeyendaBody() {
  const body = document.getElementById('leyenda-body');
  const btn  = document.getElementById('leyenda-toggle-btn');
  leyendaBodyVisible = !leyendaBodyVisible;
  body.style.display = leyendaBodyVisible ? 'block' : 'none';
  btn.classList.toggle('collapsed', !leyendaBodyVisible);
}

// ─── LEYENDA ZONIFICACIÓN ZMBT ──────────────────────────────────
function construirLeyendaZmbt() {
  const body = document.getElementById('leyenda-zmbt-body');
  if (body.querySelector('.leyenda-item')) return;
  for (const [val, simb] of Object.entries(ZMBT_SIMB)) {
    if (val === '') continue;
    const item = document.createElement('div');
    item.className = 'leyenda-item';
    item.innerHTML = `
      <div class="leyenda-swatch" style="background:${simb.hex};border-color:#6e6e6e;"></div>
      <span class="leyenda-text">${simb.label || val}</span>`;
    body.appendChild(item);
  }
}

let leyendaZmbtBodyVisible = true;

function toggleLeyendaZmbt(visible) {
  document.getElementById('leyenda-zmbt').style.display = visible ? 'block' : 'none';
}

function toggleLeyendaZmbtBody() {
  const body = document.getElementById('leyenda-zmbt-body');
  const btn  = document.getElementById('leyenda-zmbt-toggle-btn');
  leyendaZmbtBodyVisible = !leyendaZmbtBodyVisible;
  body.style.display = leyendaZmbtBodyVisible ? 'block' : 'none';
  btn.classList.toggle('collapsed', !leyendaZmbtBodyVisible);
}

// ─────────────────────────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────────────────────────

// Reposicionar popup universal al hacer pan/zoom
map.on('move zoom', function() {
  const pop = document.getElementById('popup-universal');
  if (pop.style.display === 'none' || !window._pupLatLng) return;
  const mapRect = document.getElementById('map').getBoundingClientRect();
  const pt      = map.latLngToContainerPoint(window._pupLatLng);
  pop.style.left = (mapRect.left + pt.x + 14) + 'px';
  pop.style.top  = (mapRect.top  + pt.y - 20) + 'px';
});

// ─── BUSCADOR DE COLONIAS ────────────────────────────────────
// ── BUSCADOR DE COLONIAS ──────────────────────────────────────
let _coloniasIndex = [];
let _coloniaActiva = null;

// Se llama cuando la capa colonias termina de cargar
function indexarColonias(geojsonLayer) {
  _coloniasIndex = [];
  geojsonLayer.eachLayer(function(lyr) {
    const p = lyr.feature && lyr.feature.properties || {};
    // Buscar el campo nombre entre los posibles nombres de columna
    const nombre = p.nombre || p.NOMBRE || p.name || p.NAME ||
                   p.colonia || p.COLONIA || p.NOM_COL || p.nom_col ||
                   p.nomcolonia || p.NOMCOLONIA ||
                   Object.values(p).find(v => typeof v === 'string' && v.length > 1) ||
                   '(sin nombre)';
    _coloniasIndex.push({
      nombre : nombre.toString(),
      lyr    : lyr,
      bounds : lyr.getBounds ? lyr.getBounds() : null
    });
  });
  _coloniasIndex.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  // Mostrar lista vacía (el usuario filtra escribiendo)
  document.getElementById('col-sin-resultados').style.display = 'block';
  document.getElementById('col-sin-resultados').textContent   = 'Escribe para buscar…';
}

function renderListaColonias(lista) {
  const cont = document.getElementById('colonias-resultados');
  const sinR = document.getElementById('col-sin-resultados');
  Array.from(cont.querySelectorAll('.colonia-item')).forEach(el => el.remove());
  if (!lista.length) {
    sinR.style.display = 'block';
    sinR.textContent   = _coloniasIndex.length ? 'Sin resultados' : 'Activa la capa Colonias primero';
    return;
  }
  sinR.style.display = 'none';
  lista.forEach(function(col) {
    const div = document.createElement('div');
    div.className = 'colonia-item';
    div.innerHTML = '<span class="ci-dot"></span><span>' + col.nombre + '</span>';
    div.addEventListener('click', function() { seleccionarColonia(col, div); });
    cont.appendChild(div);
  });
}

function filtrarColonias() {
  const q = document.getElementById('col-input').value.trim().toLowerCase();
  if (!q) {
    // Sin texto: limpiar lista
    Array.from(document.getElementById('colonias-resultados').querySelectorAll('.colonia-item')).forEach(el => el.remove());
    const sinR = document.getElementById('col-sin-resultados');
    sinR.style.display = 'block';
    sinR.textContent   = _coloniasIndex.length ? 'Escribe para buscar…' : 'Activa la capa Colonias primero';
    return;
  }
  const filtrada = _coloniasIndex.filter(c => c.nombre.toLowerCase().includes(q));
  renderListaColonias(filtrada);
}

function limpiarBusquedaColonias() {
  document.getElementById('col-input').value = '';
  filtrarColonias();
  if (_coloniaActiva) { _coloniaActiva.div.classList.remove('activa'); _coloniaActiva = null; }
  if (window._selLyr && window._selStyle) {
    try { window._selLyr.setStyle(window._selStyle); } catch(_) {}
    window._selLyr = null; window._selStyle = null;
  }
  if (_mlZ && _mlZ.getLayer('colonias-sel'))
    _mlZ.setFilter('colonias-sel', ['==', 'gid', -1]);
}

function seleccionarColonia(col, div) {
  // Restaurar highlight anterior
  if (window._selLyr && window._selStyle) {
    try {
      window._selLyr.setStyle(window._selStyle);
      if (window._selLyr.redraw) window._selLyr.redraw();
    } catch(_) {}
  }
  if (_coloniaActiva) _coloniaActiva.div.classList.remove('activa');

  // Highlight: solo contorno cyan grueso, sin relleno
  window._selLyr   = col.lyr;
  window._selStyle = getStyleFn('colonias')(col.lyr.feature);
  col.lyr.setStyle({ color:'#00e5ff', weight:5, opacity:1,
                     fillColor: window._selStyle.fillColor,
                     fillOpacity: window._selStyle.fillOpacity });
  if (col.lyr.redraw) col.lyr.redraw();
  // Selección cyan en MapLibre (el render visual de colonias está ahí)
  const gid = col.lyr.feature?.properties?.gid ?? -1;
  if (_mlZ && _mlZ.getLayer('colonias-sel'))
    _mlZ.setFilter('colonias-sel', ['==', 'gid', gid]);

  div.classList.add('activa');
  _coloniaActiva = { div };

  // Zoom al polígono
  if (col.bounds) map.fitBounds(col.bounds, { padding: [40, 40] });
}

// ─────────────────────────────────────────────────────────────
//  HANDLER GLOBAL DE CLICK — registrado una sola vez al inicio
//  Atiende: Zonificación MVT, Colonias, Delegaciones y ZMBT
// ─────────────────────────────────────────────────────────────
map.on('click', async function _clickGlobal(e){
  const zonifActiva        = capasActivas['zonificacion'];
  const coloniasActiva     = capasActivas['colonias'];
  const delegacionesActiva = capasActivas['delegaciones'];
  const zmbtActiva         = capasActivas['zonificacion ppdu zmbt 2018'];
  if (!zonifActiva && !coloniasActiva && !delegacionesActiva && !zmbtActiva) return;

  // ── Consultar zonificación vía RPC ──
  let zonifHtml = '', zonifColor = '#606060', zonifGid = -1;
  if (zonifActiva) {
    try {
      const res = await fetch(supabaseUrl + '/rest/v1/rpc/zonif_en_punto', {
        method: 'POST',
        headers: { 'apikey': supabaseKey, 'Authorization': 'Bearer ' + supabaseKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_lat: e.latlng.lat, p_lng: e.latlng.lng })
      });
      if (res.ok) {
        const rows = await res.json();
        if (rows && rows.length) {
          const props = rows[0];
          zonifGid = props.gid ?? -1;
          for (const [k,v] of Object.entries(props)) {
            if (v===null||v===undefined||v==='') continue;
            if (k==='geom'||k==='geometry'||k==='gid') continue;
            zonifHtml += `<tr><td>${k}</td><td>${v}</td></tr>`;
          }
          const uso = props['Uso de Suelo'] || '';
          zonifColor = ZONIF_SIMB[uso]?.hex || '#606060';
          window._lastZonifUso = uso;
        }
      }
    } catch(_) {}
    if (_mlZ) {
      if (_mlZ.getLayer('zonif-sel-fill')) _mlZ.setFilter('zonif-sel-fill', ['==','gid', zonifGid]);
      if (_mlZ.getLayer('zonif-sel-line')) _mlZ.setFilter('zonif-sel-line', ['==','gid', zonifGid]);
    }
  }

  // Ray casting point-in-polygon
  function ptInRing(pt, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1];
      const xj = ring[j][0], yj = ring[j][1];
      if (((yi > pt[1]) !== (yj > pt[1])) &&
          (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi))
        inside = !inside;
    }
    return inside;
  }
  function ptInGeom(pt, geom) {
    if (!geom) return false;
    if (geom.type === 'Polygon')
      return ptInRing(pt, geom.coordinates[0]);
    if (geom.type === 'MultiPolygon')
      return geom.coordinates.some(poly => ptInRing(pt, poly[0]));
    return false;
  }

  // ── Buscar colonia ──
  let coloniaHtml = '', coloniaColor = '#0000cc', coloniaGid = -1;
  if (coloniasActiva && leafletLayers['colonias']) {
    const pt = [e.latlng.lng, e.latlng.lat];
    leafletLayers['colonias'].eachLayer(lyr => {
      if (coloniaGid !== -1) return;
      const feature = lyr.feature;
      if (!feature || !ptInGeom(pt, feature.geometry)) return;
      coloniaGid = feature.properties?.gid ?? -1;
      const props = feature.properties || {};
      if (_mlZ && _mlZ.getLayer('colonias-sel'))
        _mlZ.setFilter('colonias-sel', ['==', 'gid', coloniaGid]);
      for (const [k,v] of Object.entries(props)) {
        if (v===null||v===undefined||v==='') continue;
        if (k==='geom'||k==='geometry'||k==='gid') continue;
        coloniaHtml += `<tr><td>${k}</td><td>${v}</td></tr>`;
      }
      coloniaColor = getRepColor('colonias', feature);
    });
  }

  // ── Buscar delegación ──
  let delegacionHtml = '', delegacionGid = -1;
  if (delegacionesActiva && leafletLayers['delegaciones']) {
    const pt = [e.latlng.lng, e.latlng.lat];
    leafletLayers['delegaciones'].eachLayer(lyr => {
      if (delegacionGid !== -1) return;
      const feature = lyr.feature;
      if (!feature || !ptInGeom(pt, feature.geometry)) return;
      delegacionGid = feature.properties?.gid ?? -1;
      const props = feature.properties || {};
      if (_mlZ && _mlZ.getLayer('delegaciones-sel'))
        _mlZ.setFilter('delegaciones-sel', ['==', 'gid', delegacionGid]);
      for (const [k,v] of Object.entries(props)) {
        if (v===null||v===undefined||v==='') continue;
        if (k==='geom'||k==='geometry'||k==='gid') continue;
        delegacionHtml += `<tr><td>${k}</td><td>${v}</td></tr>`;
      }
    });
  }

  // ── Buscar ZMBT ──
  let zmbtHtml = '', zmbtColor = '#ff5261', zmbtGid = -1;
  if (zmbtActiva && leafletLayers['zonificacion ppdu zmbt 2018']) {
    const pt = [e.latlng.lng, e.latlng.lat];
    leafletLayers['zonificacion ppdu zmbt 2018'].eachLayer(lyr => {
      if (zmbtGid !== -1) return;
      const feature = lyr.feature;
      if (!feature || !ptInGeom(pt, feature.geometry)) return;
      zmbtGid = feature.properties?.gid ?? feature.properties?.objectid ?? -1;
      const props = feature.properties || {};
      const nomZonif = props['NOM_ZONIF'] || props['nom_zonif'] || '';
      zmbtColor = ZMBT_SIMB[nomZonif]?.hex || '#ff5261';
      window._lastZmbtNomZonif = nomZonif;
      for (const [k, v] of Object.entries(props)) {
        if (v === null || v === undefined || v === '') continue;
        if (k === 'geom' || k === 'geometry' || k === 'gid' || k === 'objectid') continue;
        zmbtHtml += `<tr><td>${k}</td><td>${v}</td></tr>`;
      }
    });
    if (_mlZ) {
      if (_mlZ.getLayer('zmbt-sel-fill')) _mlZ.setFilter('zmbt-sel-fill', ['==', 'gid', zmbtGid]);
      if (_mlZ.getLayer('zmbt-sel-line')) _mlZ.setFilter('zmbt-sel-line', ['==', 'gid', zmbtGid]);
    }
  }

  if (!zonifHtml && !coloniaHtml && !delegacionHtml && !zmbtHtml) return;

  mostrarInfoEnPanel([
    { titulo: '📍 Fraccionamientos',  color: coloniaColor, html: coloniaHtml,    visible: coloniasActiva     && coloniaHtml    !== '' },
    { titulo: '📍 Delegaciones',      color: '#333333',    html: delegacionHtml, visible: delegacionesActiva && delegacionHtml !== '' },
    { titulo: '📍 Zonificación',      color: zonifColor,   html: zonifHtml,      visible: zonifActiva        && zonifHtml      !== '' },
    { titulo: '📍 Zonificación ZMBT', color: zmbtColor,    html: zmbtHtml,       visible: zmbtActiva         && zmbtHtml       !== '' },
  ]);
  // Inyectar botón de compatibilidad si hay uso de suelo con datos
  if (zonifActiva && zonifHtml && window._lastZonifUso) {
    inyectarCompatBtn(window._lastZonifUso);
  }
  if (zmbtActiva && zmbtHtml && window._lastZmbtNomZonif) {
    inyectarCompatBtnZmbt(window._lastZmbtNomZonif);
  }
  L.DomEvent.stopPropagation(e);
});
buildPanel();
actualizarZoomIndicador();

// ── Activar capas de Zonificación al inicio ──
(async () => {
  // Busca dinámicamente los índices de las dos capas de zonificación
  const idxZonif = CAPAS.findIndex(c => c.tabla === 'zonificacion');
  const idxZmbt  = CAPAS.findIndex(c => c.tabla === 'zonificacion ppdu zmbt 2018');
  if (idxZonif >= 0) {
    const chk = document.getElementById('chk_' + idxZonif);
    if (chk) chk.checked = true;
    await toggleCapa(idxZonif, true);
  }
  if (idxZmbt >= 0) {
    const chk = document.getElementById('chk_' + idxZmbt);
    if (chk) chk.checked = true;
    await toggleCapa(idxZmbt, true);
  }
})();

// Panel capas desplegable
function togglePanelCapas() {
  const panel = document.getElementById("panel-capas");
  const icon  = document.getElementById("capas-tab-icon");
  panel.classList.toggle("collapsed");
  icon.textContent = panel.classList.contains("collapsed") ? "▶ CAPAS" : "◀ CAPAS";
  // Notificar a Leaflet que el mapa cambió de tamaño
  setTimeout(() => map.invalidateSize(), 320);
}

function toggleCapasPanel() {
  const panel = document.getElementById("panel-capas");
  const btn   = document.getElementById("btn-toggle-capas");
  panel.classList.toggle("collapsed");
  btn.innerHTML = panel.classList.contains("collapsed") ? "&#9654;" : "&#9664;";
  setTimeout(() => map.invalidateSize(), 400);
}

function togglePanelDerecho() {
  const panel = document.getElementById("panel");
  const btn   = document.getElementById("btn-toggle-panel");
  panel.classList.toggle("collapsed");
  btn.innerHTML = panel.classList.contains("collapsed") ? "&#9664;" : "&#9654;";
  setTimeout(() => map.invalidateSize(), 400);
}
