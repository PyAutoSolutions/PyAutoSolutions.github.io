"use strict";
/* TODOS LOS SERVICIOS Y PRECIOS ESTÁN AQUÍ.
   Para cambiar un precio o un texto, cámbialo en esta lista y guarda. La página, el buscador y el cotizador lo toman de aquí.
   Después corre «node actualizar.mjs»: copia los nombres y precios al HTML, para Google y para quien no tenga JavaScript.

   id       parte final del enlace directo: #servicio-citas
   nivel    arreglo, pagina o sistema
   cat      excel, ventas, dinero, operacion o web
   precio   en pesos. desde: true agrega la palabra «desde»
   muestra  true si se desarrolla a la medida y se enseña una muestra antes del anticipo
   demo     pestaña de «Prueba un sistema» que lo enseña, si hay
   claves   otras palabras con las que la gente lo busca */
const CATEGORIAS = { excel: "Excel y archivos", ventas: "Ventas y clientes", dinero: "Dinero", operacion: "Operación", web: "Páginas web" };

const SERVICIOS = [
  // ---------- Arreglos sencillos en un archivo de Excel ----------
  { id: "corregir-formulas", nivel: "arreglo", cat: "excel", nombre: "Corregir fórmulas", precio: 150, desde: true,
    frase: "Tu archivo vuelve a sumar bien.",
    problema: "Tu archivo marca error o los totales no cuadran.",
    incluye: "Reviso las fórmulas de un archivo, corrijo las que fallan y te digo cuáles cambié.",
    para: "Quien ya tiene su Excel y solo necesita que funcione.", claves: "error ref sumar totales cuadrar buscarv sumif excel arreglar" },
  { id: "limpiar-datos", nivel: "arreglo", cat: "excel", nombre: "Limpiar datos", precio: 200, desde: true,
    frase: "Una lista sin repetidos ni huecos.",
    problema: "Tu lista tiene repetidos, espacios y datos escritos de mil formas.",
    incluye: "Quito repetidos, corrijo formatos y te dejo una lista ordenada, con un resumen de lo que cambié.",
    para: "Listas de clientes, productos o contactos.", claves: "duplicados repetidos ordenar lista clientes excel base" },
  { id: "reporte-sencillo", nivel: "arreglo", cat: "excel", nombre: "Reporte sencillo", precio: 300, desde: true,
    frase: "Tus datos resumidos en una hoja.",
    problema: "Tienes los datos, pero no se entiende qué dicen.",
    incluye: "Un resumen con totales, tabla dinámica y gráfica, dentro de tu mismo archivo.",
    para: "Quien entrega cuentas cada semana o cada mes.", claves: "resumen grafica tabla dinamica totales excel" },
  { id: "hoja-inventario", nivel: "arreglo", cat: "excel", nombre: "Hoja de inventario", precio: 400,
    frase: "Entradas, salidas y existencias en un archivo.",
    problema: "Llevas lo que entra y sale en una libreta.",
    incluye: "Una hoja para anotar entradas y salidas que te dice cuánto te queda.",
    para: "Negocios chicos que apenas empiezan a llevar control.", claves: "existencias stock almacen bodega libreta productos excel" },

  // ---------- Página web ----------
  { id: "pagina-web", nivel: "pagina", cat: "web", nombre: "Página web sencilla", precio: 1500, enlace: "muestra",
    frase: "Que te encuentren y te escriban.",
    problema: "La gente no te encuentra en internet o te pregunta lo mismo todos los días.",
    incluye: "Servicios, horario, ubicación y un botón para que los clientes escriban. Incluye una ronda de cambios.",
    para: "Cualquier negocio que todavía no tiene página.", claves: "sitio internet google facebook negocio horario ubicacion pagina" },

  // ---------- Sistemas a la medida: Excel y archivos ----------
  { id: "reporte-automatico", nivel: "sistema", cat: "excel", nombre: "Reporte automático en Excel", precio: 10000,
    frase: "Junta los archivos de todos en un solo reporte.",
    problema: "Cada mes juntas a mano los Excel de todos.",
    incluye: "Une hasta 5 archivos, limpia datos, hace los totales y entrega el reporte en Excel y PDF, con una lista de los errores que encontró.",
    para: "Negocios con varias sucursales, vendedores o áreas.", claves: "consolidar unir juntar archivos mes mensual cierre" },
  { id: "tablero-ventas", nivel: "sistema", cat: "excel", nombre: "Tablero de ventas", precio: 10000, demo: "tablero",
    frase: "Cómo va el negocio, en una pantalla.",
    problema: "Abres muchos archivos para saber cómo va el negocio.",
    incluye: "Hasta 8 indicadores, filtros por fecha, vendedor y producto, y comparación contra el año anterior. Una fuente de datos.",
    para: "Distribuidores y equipos de ventas.", claves: "dashboard graficas indicadores metas vendedores" },
  { id: "inventario-excel", nivel: "sistema", cat: "excel", nombre: "Inventario en Excel", precio: 10000,
    frase: "Lo que te queda y lo que toca pedir.",
    problema: "No sabes qué te queda ni qué toca pedir.",
    incluye: "Compras, ventas, existencias y aviso de qué volver a pedir. Hasta 100 productos y una persona a la vez.",
    para: "Tiendas, bodegas y refaccionarias.", claves: "stock almacen existencias resurtir productos" },
  { id: "automatizar-archivos", nivel: "sistema", cat: "excel", nombre: "Automatización de archivos", precio: 10000,
    frase: "Un programa limpia y junta por ti.",
    problema: "Pierdes horas limpiando archivos.",
    incluye: "Un programa que junta CSV y Excel, quita repetidos, revisa los datos y saca el reporte solo, con instrucciones.",
    para: "Despachos y oficinas administrativas.", claves: "csv python programa repetidos copiar pegar horas" },
  { id: "revision-excel", nivel: "sistema", cat: "excel", nombre: "Revisión completa de errores en Excel", precio: 10000,
    frase: "Encuentra el número que está mal.",
    problema: "Un número mal puesto puede salir caro.",
    incluye: "Revisión de un libro grande y un informe con hoja, celda, problema y explicación.",
    para: "Quien toma decisiones con un libro grande.", claves: "auditoria formulas celdas equivocado libro" },
  { id: "compras", nivel: "sistema", cat: "excel", nombre: "Compras y proveedores", precio: 10000, muestra: true,
    frase: "Qué pediste, qué falta y qué subió.",
    problema: "No sabes qué pediste, qué falta por llegar ni qué subió de precio.",
    incluye: "Compras, proveedores, pedidos pendientes y cambios de precio en un solo archivo.",
    para: "Talleres, restaurantes y oficinas.", claves: "pedidos ordenes surtir insumos" },

  // ---------- Ventas y clientes ----------
  { id: "inventario-web", nivel: "sistema", cat: "ventas", nombre: "Inventario y ventas en web", precio: 10000, muestra: true, demo: "inventario",
    frase: "Todos venden con las mismas existencias.",
    problema: "El inventario está en una libreta o en un Excel que solo una persona puede usar.",
    incluye: "Existencias, ventas, crédito y cobros, usuarios de administrador y empleado, y alertas. Si queda una pieza, no se vende dos veces. Una sucursal.",
    para: "Tiendas y distribuidoras.", claves: "stock almacen empleados libreta fiado cobrar" },
  { id: "tienda", nivel: "sistema", cat: "ventas", nombre: "Tienda en línea conectada al inventario", precio: 10000, muestra: true, demo: "inventario",
    frase: "Si se acaba, aparece agotado.",
    problema: "Vendes por internet algo que ya no tienes.",
    incluye: "Catálogo, pedidos y existencias conectadas. Si se acaba, aparece agotado.",
    para: "Negocios que ya venden por internet.", claves: "ecommerce vender internet carrito agotado online" },
  { id: "cotizador", nivel: "sistema", cat: "ventas", nombre: "Cotizador con reglas y descuentos", precio: 10000, muestra: true, demo: "cotizador",
    frase: "Cotiza rápido sin vender barato.",
    problema: "Cotizas uno por uno y a veces vendes muy barato.",
    incluye: "Precios, combinaciones, descuentos e IVA, PDF con logo y folio, historial y límite para no vender por debajo del margen.",
    para: "Instaladores, talleres y proveedores.", claves: "cotizacion presupuesto precio pdf iva margen" },
  { id: "citas", nivel: "sistema", cat: "ventas", nombre: "Sistema de citas", precio: 10000, muestra: true, demo: "citas",
    frase: "Tus clientes apartan solos y nada se encima.",
    problema: "Se enciman las citas o se pierden en los mensajes.",
    incluye: "Página para apartar, horarios y días libres, bloqueo de horas ocupadas, recordatorio por correo y panel para mover o cancelar.",
    para: "Estéticas, consultorios, talleres y veterinarias.", claves: "agenda reservar apartar calendario horario turno consulta" },
  { id: "crm", nivel: "sistema", cat: "ventas", nombre: "Seguimiento de clientes, CRM", precio: 10000, muestra: true,
    frase: "Que no se te vaya nadie que quería comprar.",
    problema: "Se te olvida contestarle a gente que quería comprar.",
    incluye: "Contactos, notas, cotizaciones, etapas y pendientes. Hasta 5 usuarios.",
    para: "Inmobiliarias, agencias y servicios.", claves: "prospectos contactos contestar olvidar seguimiento mensajes" },
  { id: "portal", nivel: "sistema", cat: "ventas", nombre: "Portal para tus clientes", precio: 10000, muestra: true,
    frase: "Cada cliente ve cómo va lo suyo.",
    problema: "Todos preguntan «¿cómo va mi pedido?».",
    incluye: "Cada cliente entra con su contraseña, ve solo su información, consulta el avance y descarga sus documentos.",
    para: "Talleres, despachos y servicios.", claves: "avance pedido documentos preguntan estado" },
  { id: "punto-venta", nivel: "sistema", cat: "ventas", nombre: "Punto de venta que funciona sin internet", precio: 10000, muestra: true,
    frase: "La caja no se detiene.",
    problema: "Se cae el internet y se detiene la caja.",
    incluye: "Ventas sin conexión y actualización cuando regresa.",
    para: "Tiendas y puestos.", claves: "caja cobrar pos tienda señal offline" },
  { id: "comisiones", nivel: "sistema", cat: "ventas", nombre: "Comisiones de vendedores", precio: 10000, muestra: true,
    frase: "Cada peso de comisión, explicado.",
    problema: "A fin de mes nadie está de acuerdo con las comisiones.",
    incluye: "Tramos, ventas compartidas y devoluciones, con el detalle de cada cálculo.",
    para: "Equipos de ventas.", claves: "vendedor bono porcentaje pagar" },

  // ---------- Dinero ----------
  { id: "facturas", nivel: "sistema", cat: "dinero", nombre: "Facturas XML contra el banco", precio: 10000, muestra: true,
    frase: "Qué facturas ya te pagaron.",
    problema: "No sabes qué facturas ya te pagaron.",
    incluye: "Lee los XML y el estado de cuenta de un banco, y separa pagadas, pendientes y dudosas en un Excel.",
    nota: "Nunca te pido tu e.firma ni contraseñas del banco o del SAT.",
    para: "Despachos contables y áreas de cobranza.", claves: "factura cfdi sat conciliacion bancaria estado cuenta contador" },
  { id: "cobranza", nivel: "sistema", cat: "dinero", nombre: "Cobranza y cuentas vencidas", precio: 10000, muestra: true, demo: "cobranza",
    frase: "Quién te debe y desde cuándo.",
    problema: "No tienes claro quién te debe y desde cuándo.",
    incluye: "Lista ordenada por atraso y recordatorios preparados para que tú los mandes.",
    para: "Negocios que venden a crédito.", claves: "me deben deudas cobrar fiado credito vencido adeudo morosos" },
  { id: "flujo", nivel: "sistema", cat: "dinero", nombre: "Flujo de efectivo", precio: 10000, muestra: true,
    frase: "Si te va a alcanzar, semana por semana.",
    problema: "No sabes si te va a alcanzar el dinero.",
    incluye: "Proyección de 13 semanas y escenarios si los clientes se atrasan. No sustituye al contador.",
    para: "Negocios pequeños y despachos.", claves: "dinero alcanza gastos nomina renta proyeccion" },
  { id: "costos", nivel: "sistema", cat: "dinero", nombre: "Costos y precios", precio: 10000, muestra: true,
    frase: "Cuánto ganas con cada producto.",
    problema: "No sabes cuánto ganas con cada producto.",
    incluye: "Costo, margen, precio sugerido y efecto de los descuentos.",
    para: "Reposterías, fabricantes y alimentos.", claves: "ganancia margen utilidad receta precio" },

  // ---------- Operación ----------
  { id: "mantenimiento", nivel: "sistema", cat: "operacion", nombre: "Control de mantenimiento", precio: 10000, muestra: true,
    frase: "El servicio toca antes de que falle.",
    problema: "Te acuerdas del mantenimiento cuando algo ya falló.",
    incluye: "Equipos, fechas, responsables, costos e historial.",
    para: "Talleres y plantas pequeñas.", claves: "maquinas equipo servicio falla descompuesto vehiculos" },
  { id: "rutas", nivel: "sistema", cat: "operacion", nombre: "Rutas de reparto", precio: 10000, muestra: true,
    frase: "El orden de entrega para cada camioneta.",
    problema: "Armas las rutas a ojo.",
    incluye: "Subes los pedidos en Excel y recibes el orden para cada camioneta, según horario y capacidad.",
    para: "Distribuidoras y negocios con entregas.", claves: "camionetas entregas envios chofer gasolina domicilio reparto" },
  { id: "gps", nivel: "sistema", cat: "operacion", nombre: "Avisos de GPS por zona", precio: 10000, muestra: true, herramienta: "tab-gps",
    frase: "Te aviso cuando entra o sale.",
    problema: "Tienes que ver el mapa todo el día.",
    incluye: "Aviso cuando un vehículo entra o sale de una zona, con filtros para reducir falsas alarmas.",
    para: "Transporte y reparto.", claves: "camionetas flotilla rastreo ubicacion mapa vehiculos geocerca" },
  { id: "sucursales", nivel: "sistema", cat: "operacion", nombre: "Tablero para varias sucursales", precio: 10000, muestra: true, demo: "tablero",
    frase: "Todas tus sucursales en una pantalla.",
    problema: "Cada sucursal manda sus números por separado.",
    incluye: "Ventas, compras e inventario de todas en una pantalla.",
    para: "Negocios con más de una sucursal.", claves: "tiendas dashboard comparar inventario" },
  { id: "produccion", nivel: "sistema", cat: "operacion", nombre: "Planeación de producción y turnos", precio: 10000, muestra: true,
    frase: "Si algo cambia, se reacomoda.",
    problema: "Si falla una máquina o falta alguien, hay que acomodar todo otra vez.",
    incluye: "Acomodo de pedidos o turnos y una nueva planeación cuando algo cambia.",
    para: "Talleres y fábricas pequeñas.", claves: "horarios empleados maquinas personal rol" },
  { id: "pronostico", nivel: "sistema", cat: "operacion", nombre: "Pronóstico de compras", precio: 10000, muestra: true,
    frase: "Cuánto pedir según lo que vendes.",
    problema: "Compras de más o te quedas sin producto.",
    incluye: "Sugerencia de cuánto pedir según tu historial. Es una estimación, no una garantía.",
    para: "Tiendas y distribuidoras.", claves: "prediccion inventario demanda resurtir pedir" },
  { id: "precios-competencia", nivel: "sistema", cat: "operacion", nombre: "Monitor de precios", precio: 10000, muestra: true,
    frase: "Te enteras cuando la competencia cambia.",
    problema: "Revisas a mano los precios de la competencia.",
    incluye: "Seguimiento en sitios que lo permiten y reporte de cambios.",
    para: "Tiendas y distribuidores.", claves: "competencia scraping comparar internet" },
  { id: "conexion", nivel: "sistema", cat: "operacion", nombre: "Conexión entre dos sistemas", precio: 10000, muestra: true,
    frase: "Captura una vez, no dos.",
    problema: "Capturas lo mismo dos veces.",
    incluye: "Paso de datos entre dos sistemas que permitan conexión, avisos si algo falla e historial. Se revisa antes de empezar.",
    para: "Negocios que usan varios programas.", claves: "api integrar programas capturar doble copiar" },
  { id: "asistente", nivel: "sistema", cat: "operacion", nombre: "Asistente de IA con tus documentos", precio: 10000, muestra: true,
    frase: "Pregunta y te dice en qué hoja está.",
    problema: "Nadie encuentra la respuesta en los manuales.",
    incluye: "Respuestas con hasta 50 documentos, dice de cuál salió cada una y avisa cuando no la encuentra. Se prueba con 30 preguntas. Puede equivocarse, así que lo importante se revisa.",
    para: "Empresas con manuales, políticas o catálogos.", claves: "inteligencia artificial chatbot bot preguntas pdf manual" },
];

const FRASE_MUESTRA = "Se desarrolla a la medida. Ves una muestra funcionando antes de pagar el anticipo.";
const pesos = (n) => "$" + n.toLocaleString("es-MX");
const precioDe = (s) => (s.desde ? "desde " : "") + pesos(s.precio);
const mensajeDe = (s) => "Hola, me interesa: " + s.nombre + ". En mi negocio pasa esto: ";

// Un renglón del catálogo. Lo usan la página y actualizar.mjs, para que siempre digan lo mismo.
const renglonHTML = (s) => `<details class="serv" id="servicio-${s.id}" data-cat="${s.cat}"><summary><span class="s-nombre">${s.nombre}</span><span class="s-frase">${s.frase}</span><b class="s-precio">${precioDe(s)}</b></summary><div class="s-dentro"><dl><div><dt>El problema que quita</dt><dd>${s.problema}</dd></div><div><dt>Qué incluye</dt><dd>${s.incluye}${s.nota ? ` <strong>${s.nota}</strong>` : ""}</dd></div><div><dt>Para quién es</dt><dd>${s.para}</dd></div><div><dt>Precio</dt><dd>${precioDe(s).replace("desde", "Desde")}${s.nivel === "sistema" ? ". 50% para empezar y 50% al entregar" : ""}</dd></div></dl>${s.muestra ? `<p class="s-muestra">${FRASE_MUESTRA}</p>` : s.nivel === "arreglo" ? '<p class="s-muestra">Para un solo archivo y un trabajo chico. Ves una muestra antes de pagar todo.</p>' : ""}<div class="acciones"><a class="boton" data-enviar data-servicio="${s.id}" href="https://m.me/1615543064966289">Preguntar por este servicio</a><button type="button" class="boton linea" data-cotizar="${s.id}">Agregar a mi cotización</button></div><p class="enlaces">${s.demo ? `<a class="enlace" href="#prueba" data-demo="${s.demo}">Probar una demostración</a>` : ""}${s.herramienta ? `<a class="enlace" href="#herramientas" data-abrir="${s.herramienta}">Probar una demostración</a>` : ""}${s.enlace ? `<a class="enlace" href="#${s.enlace}">Ver cómo quedaría</a>` : ""}<button type="button" class="texto-b" data-enlace="${s.id}">Copiar enlace directo</button></p></div></details>`;

// Una casilla del cotizador
const casillaHTML = (s) => `<label data-cat="${s.cat}"><input type="checkbox" data-id="${s.id}" data-nombre="${s.nombre}" data-precio="${s.precio}"${s.desde ? " data-desde" : ""}${s.id === "pagina-web" ? " checked" : ""}><span>${s.nombre}<small>${s.id === "pagina-web" ? "Incluye una ronda de cambios" : s.frase}</small></span><b>${precioDe(s)}</b></label>`;

// Busca sin importar acentos, mayúsculas ni plurales.
const simple = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const VACIAS = new Set("a al con cual como de del el en es la las lo los me mi mis no o para por que se si sin su sus te tu un una y ya yo quiero necesito tengo hay cada mucho muchas muchos".split(" "));
const raices = (t) => simple(t).split(/[^a-z0-9]+/).filter(Boolean).map((p) => (p.length > 4 ? p.replace(/(es|s)$/, "") : p));
function buscarServicios(texto) {
  let pedidas = raices(texto).filter((p) => !VACIAS.has(p));
  if (!pedidas.length) return texto.trim() ? [] : SERVICIOS.slice();
  const puntos = SERVICIOS.map((s) => {
    const zonas = [[s.nombre, 6], [s.claves, 4], [s.problema + " " + s.frase, 3], [s.para, 2], [s.incluye + " " + CATEGORIAS[s.cat], 1]].map(([t, v]) => [raices(t), v]);
    const cada = pedidas.map((p) => Math.max(0, ...zonas.map(([z, v]) => (z.some((w) => w.startsWith(p) || (w.length > 4 && p.startsWith(w))) ? v : 0))));
    return { s, todas: cada.every(Boolean), total: cada.reduce((a, b) => a + b, 0) };
  });
  const completas = puntos.filter((p) => p.todas), lista = completas.length ? completas : puntos.filter((p) => p.total >= 3);
  return lista.sort((a, b) => b.total - a.total).map((p) => p.s);
}
if (typeof module !== "undefined") module.exports = { CATEGORIAS, SERVICIOS, renglonHTML, casillaHTML, precioDe, pesos, buscarServicios };
