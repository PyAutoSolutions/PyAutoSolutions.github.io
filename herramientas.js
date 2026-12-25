"use strict";

/* ---------- Pestañas ---------- */
const abrirPestana = (id, enfocar) => {
  const cual = document.getElementById(id);
  cual.closest("[role=tablist]").querySelectorAll("[role=tab]").forEach((p) => {
    const activa = p === cual;
    p.setAttribute("aria-selected", activa);
    p.tabIndex = activa ? 0 : -1;
    document.getElementById(p.getAttribute("aria-controls")).hidden = !activa;
  });
  if (enfocar) cual.focus();
  // En celular las pestañas se pasan de lado: la elegida queda a la vista, sin mover la página.
  const fila = cual.parentElement;
  fila.scrollLeft = cual.offsetLeft - fila.offsetLeft - 20;
  if (id === "tab-qr") prepararQR();
  document.dispatchEvent(new CustomEvent("pestana", { detail: id }));
};
document.querySelectorAll("[role=tablist]").forEach((grupo) => {
  const pestanas = [...grupo.querySelectorAll("[role=tab]")];
  pestanas.forEach((p, i) => {
    p.addEventListener("click", () => abrirPestana(p.id));
    p.addEventListener("keydown", (e) => {
      const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (paso) abrirPestana(pestanas[(i + paso + pestanas.length) % pestanas.length].id, true);
    });
  });
  abrirPestana(pestanas[0].id);
});
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-abrir],[data-demo]");
  if (a) abrirPestana(a.dataset.abrir || "d-" + a.dataset.demo);
});

/* ---------- 1. Revisor de Excel ---------- */
const EJEMPLO = [
  ["Cliente", "Producto", "Cantidad", "Precio", "Total"],
  ["Ana López", "Concha", "12", "14", "=C2*D2"],
  ["Luis Ruiz ", "Bolillo", "30", "4", "=C3*D3"],
  ["Ana López", "Concha", "12", "14", "=C4*D4"],
  ["Marta Díaz", "Oreja", "8", "15", "=C5*D4"],
  ["", "", "", "", ""],
  ["Jorge  Peña", "Cuernito", "10", "$16", "=C7*D7"],
  ["Rosa Gil", "Concha", "", "14", "=C8*D8"],
  ["Iván Mora", "Oreja", "5", "15", "#¡REF!"],
];

// Separa el texto en celdas. Respeta las comillas del formato CSV.
function leerTabla(texto) {
  texto = texto.replace(/\r\n?/g, "\n");
  const primera = texto.split("\n")[0];
  const separador = primera.includes("\t") ? "\t" : primera.includes(";") ? ";" : ",";
  const filas = [];
  let fila = [], celda = "", comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') { celda += '"'; i++; }
      else if (c === '"') comillas = false;
      else celda += c;
    } else if (c === '"' && celda === "") comillas = true;
    else if (c === separador) { fila.push(celda); celda = ""; }
    else if (c === "\n") { fila.push(celda); filas.push(fila); fila = []; celda = ""; }
    else celda += c;
  }
  if (celda !== "" || fila.length) { fila.push(celda); filas.push(fila); }
  const ancho = Math.max(0, ...filas.map((f) => f.length));
  return filas.map((f) => [...f, ...Array(ancho - f.length).fill("")]);
}

const letra = (n) => {
  let s = "";
  for (n++; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};
const numeroColumna = (s) => [...s].reduce((t, c) => t * 26 + c.charCodeAt(0) - 64, 0) - 1;
const limpiar = (s) => s.replace(/[\s\u00a0]+/g, " ").trim();

// Escribe una fórmula según su posición. Si dos celdas hacen lo mismo, dan el mismo texto.
function patron(formula, f, c) {
  return formula.toUpperCase().split(/("[^"]*")/).map((parte, i) => i % 2 ? parte :
    parte.replace(/(\$?)\b([A-Z]{1,3})(\$?)(\d+)\b(?!\()/g, (_, fijaC, col, fijaF, fil) =>
      "R" + (fijaF ? fil : "[" + (fil - 1 - f) + "]") + "C" + (fijaC ? col : "[" + (numeroColumna(col) - c) + "]"))
  ).join("").replace(/\s/g, "");
}

function revisar(filas) {
  const avisos = [];
  const avisar = (f, c, tipo, texto) => avisos.push({ f, c, tipo, texto });
  const vacia = (fila) => fila.every((x) => limpiar(x) === "");
  const vistas = new Map();
  filas.forEach((fila, f) => {
    if (vacia(fila)) { avisar(f, -1, "Fila vacía", "Fila " + (f + 1) + " vacía"); return; }
    // Para comparar filas, las fórmulas cuentan por lo que hacen, no por su número de fila.
    const clave = fila.map((x, c) => x.startsWith("=") ? patron(x, f, c) : limpiar(x).toLowerCase()).join("\u0001");
    if (f > 0 && vistas.has(clave)) avisar(f, -1, "Fila repetida", "Fila " + (f + 1) + " igual a la fila " + (vistas.get(clave) + 1));
    else vistas.set(clave, f);
    fila.forEach((x, c) => {
      const donde = letra(c) + (f + 1);
      if (/^#(¡|N\/|REF|DIV|VALUE|NAME|NULL|NUM|N\/A|¿)/i.test(x.trim())) avisar(f, c, "Error de Excel", donde + " tiene el error " + x.trim());
      else if (x !== "" && x !== limpiar(x)) avisar(f, c, "Espacios de más", donde + " tiene espacios de más");
    });
  });
  const ancho = filas[0] ? filas[0].length : 0;
  for (let c = 0; c < ancho; c++) {
    const datos = filas.map((fila, f) => ({ x: fila[c].trim(), f })).filter((d) => d.f > 0 && !vacia(filas[d.f]));
    const formulas = datos.filter((d) => d.x.startsWith("="));
    if (formulas.length > 2) {
      const cuenta = {};
      formulas.forEach((d) => { d.p = patron(d.x, d.f, c); cuenta[d.p] = (cuenta[d.p] || 0) + 1; });
      const [comun, veces] = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0];
      if (veces > formulas.length / 2) formulas.forEach((d) => {
        if (d.p !== comun) avisar(d.f, c, "Fórmula distinta", letra(c) + (d.f + 1) + " no sigue la fórmula de su columna");
      });
    }
    const numeros = datos.filter((d) => /^-?\d+(\.\d+)?$/.test(d.x));
    if (numeros.length > 1 && numeros.length >= datos.length / 2) datos.forEach((d) => {
      if (d.x === "") avisar(d.f, c, "Dato faltante", letra(c) + (d.f + 1) + " está vacía");
      else if (/^[$\s]*-?[\d,]+(\.\d+)?\s*$/.test(d.x) && !/^-?\d+(\.\d+)?$/.test(d.x))
        avisar(d.f, c, "Formato distinto", letra(c) + (d.f + 1) + " está escrita diferente: " + d.x);
      else if (!d.x.startsWith("=") && !d.x.startsWith("#") && !/^-?\d+(\.\d+)?$/.test(d.x))
        avisar(d.f, c, "Texto en números", letra(c) + (d.f + 1) + " tiene texto donde van números");
    });
  }
  return avisos.sort((a, b) => a.f - b.f || a.c - b.c);
}

{
  const $ = (id) => document.getElementById(id);
  const caja = $("ex-datos"), tabla = $("ex-tabla"), lista = $("ex-lista"), resumen = $("ex-resumen");
  const MAX = 60;
  const pintar = () => {
    const filas = leerTabla(caja.value);
    tabla.replaceChildren(); lista.replaceChildren();
    if (!filas.length) { resumen.textContent = "Pega tu tabla para empezar."; return; }
    const avisos = revisar(filas);
    const encabezado = tabla.insertRow();
    ["", ...filas[0].map((_, c) => letra(c))].forEach((t) => {
      const th = document.createElement("th"); th.textContent = t; encabezado.append(th);
    });
    filas.slice(0, MAX).forEach((fila, f) => {
      const tr = tabla.insertRow();
      const th = document.createElement("th"); th.textContent = f + 1; tr.append(th);
      const suyos = avisos.filter((a) => a.f === f);
      if (suyos.some((a) => a.c < 0)) tr.className = "mal";
      fila.forEach((x, c) => {
        const td = tr.insertCell(); td.textContent = x;
        const mio = suyos.find((a) => a.c === c);
        if (mio) { td.className = "mal"; td.title = mio.tipo; }
      });
    });
    avisos.slice(0, 40).forEach((a) => {
      const li = document.createElement("li"), b = document.createElement("b");
      b.textContent = a.tipo; li.append(b, a.texto); lista.append(li);
    });
    const extra = avisos.length > 40 ? " Se muestran los primeros 40." : filas.length > MAX ? " La tabla muestra las primeras " + MAX + " filas." : "";
    resumen.textContent = avisos.length === 0 ? "No encontré problemas en " + filas.length + " filas."
      : avisos.length + (avisos.length === 1 ? " cosa" : " cosas") + " por revisar en " + filas.length + " filas." + extra;
  };
  $("ex-ejemplo").addEventListener("click", () => { caja.value = EJEMPLO.map((f) => f.join("\t")).join("\n"); pintar(); });
  $("ex-borrar").addEventListener("click", () => { caja.value = ""; pintar(); caja.focus(); });
  $("ex-copiar").addEventListener("click", () => {
    const filas = leerTabla(caja.value);
    if (!filas.length) return avisoCorto("Primero pega una tabla.");
    // Solo quita espacios. Borrar filas movería las fórmulas, así que eso se deja a la persona.
    copiar(filas.map((f) => f.map((x) => x.startsWith("=") ? x : limpiar(x)).join("\t")).join("\n"), "Tabla copiada sin espacios de más.");
  });
  $("ex-reporte").addEventListener("click", () => {
    const avisos = [...lista.children].map((li) => "- " + li.firstChild.textContent + ": " + li.lastChild.textContent);
    if (!avisos.length) return avisoCorto("No hay avisos que copiar.");
    copiar(resumen.textContent + "\n" + avisos.join("\n"), "Lista copiada.");
  });
  let espera;
  caja.addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(pintar, 250); });
  $("ex-ejemplo").click();
}

/* ---------- 2. Zonas GPS ---------- */
{
  const $ = (id) => document.getElementById(id);
  const mapa = $("gps-mapa"), auto = $("gps-auto"), zona = $("gps-zona"), radio = $("gps-radio");
  const centro = { x: 250, y: 180 }, METROS = 2;
  const ruta = [[120, 262], [120, 92], [330, 92], [330, 238], [470, 229], [470, 92], [330, 92], [120, 92], [120, 262]];
  let pos = { x: 120, y: 262 }, dentro = null, moviendo = false, cuadro = 0;
  const colocar = (x, y) => {
    pos = { x: Math.max(16, Math.min(544, x)), y: Math.max(16, Math.min(344, y)) };
    const r = +radio.value / METROS;
    const d = Math.hypot(pos.x - centro.x, pos.y - centro.y);
    auto.setAttribute("transform", `translate(${pos.x} ${pos.y})`);
    zona.setAttribute("r", r);
    $("gps-metros").textContent = radio.value + " m";
    $("gps-distancia").textContent = Math.round(d * METROS) + " m";
    const ahora = d <= r;
    $("gps-estado").textContent = ahora ? "Dentro de la zona" : "Fuera de la zona";
    zona.classList.toggle("fuera", !ahora);
    if (dentro !== null && ahora !== dentro) {
      const li = document.createElement("li"), t = document.createElement("time");
      t.textContent = new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
      li.append(t, ahora ? "Entró a la zona" : "Salió de la zona");
      $("gps-eventos").prepend(li);
      while ($("gps-eventos").children.length > 5) $("gps-eventos").lastChild.remove();
      $("gps-vacio").hidden = true;
    }
    dentro = ahora;
  };
  const punto = (e) => {
    const c = mapa.getBoundingClientRect();
    return [(e.clientX - c.left) * 560 / c.width, (e.clientY - c.top) * 360 / c.height];
  };
  const parar = () => { cancelAnimationFrame(cuadro); cuadro = 0; $("gps-ruta").textContent = "Recorrer la ruta"; };
  auto.addEventListener("pointerdown", (e) => { parar(); moviendo = true; auto.setPointerCapture(e.pointerId); e.preventDefault(); });
  auto.addEventListener("pointermove", (e) => { if (moviendo) colocar(...punto(e)); });
  ["pointerup", "pointercancel"].forEach((n) => auto.addEventListener(n, () => { moviendo = false; }));
  auto.addEventListener("keydown", (e) => {
    const p = { ArrowUp: [0, -12], ArrowDown: [0, 12], ArrowLeft: [-12, 0], ArrowRight: [12, 0] }[e.key];
    if (p) { e.preventDefault(); parar(); colocar(pos.x + p[0], pos.y + p[1]); }
  });
  radio.addEventListener("input", () => colocar(pos.x, pos.y));
  $("gps-ruta").addEventListener("click", () => {
    if (cuadro) return parar();
    const tramos = ruta.slice(1).map((b, i) => ({ a: ruta[i], b, l: Math.hypot(b[0] - ruta[i][0], b[1] - ruta[i][1]) }));
    const largo = tramos.reduce((s, t) => s + t.l, 0), inicio = performance.now();
    $("gps-ruta").textContent = "Detener";
    const paso = (t) => {
      let d = Math.max(0, t - inicio) * 0.16;
      if (d >= largo) { colocar(...ruta[ruta.length - 1]); return parar(); }
      for (const s of tramos) {
        if (d <= s.l) { colocar(s.a[0] + (s.b[0] - s.a[0]) * d / s.l, s.a[1] + (s.b[1] - s.a[1]) * d / s.l); break; }
        d -= s.l;
      }
      cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
  });
  colocar(pos.x, pos.y);
}

/* ---------- 3. Enlace y código QR ---------- */
let qrPedido = false;
function prepararQR() {
  if (qrPedido) return;
  qrPedido = true;
  const s = document.createElement("script");
  s.src = "qr.js";
  s.onload = pintarQR;
  s.onerror = () => { qrPedido = false; document.getElementById("qr-ayuda").textContent = "No se pudo cargar el generador. Revisa tu conexión y abre esta pestaña otra vez."; };
  document.head.append(s);
}
function pintarQR() {
  const $ = (id) => document.getElementById(id);
  const numero = $("qr-numero").value.replace(/\D/g, ""), listo = numero.length === 10;
  $("qr-salida").hidden = !listo;
  $("qr-ayuda").textContent = listo || !numero ? "Escribe los 10 dígitos de tu negocio. No se guardan ni se envían."
    : numero.length < 10 ? "Faltan " + (10 - numero.length) + " dígitos." : "Sobran " + (numero.length - 10) + " dígitos. Escríbelo sin el 52.";
  if (!listo || typeof qrcode === "undefined") return;
  const texto = $("qr-mensaje").value.trim();
  const url = "https://wa.me/52" + numero + (texto ? "?text=" + encodeURIComponent(texto) : "");
  $("qr-enlace").textContent = url;
  $("qr-probar").href = url;
  const q = qrcode(0, "M");
  q.addData(url);
  q.make();
  const n = q.getModuleCount(), lado = 12, borde = 4, lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = (n + borde * 2) * lado;
  const g = lienzo.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, lienzo.width, lienzo.height);
  g.fillStyle = "#12263F";
  for (let f = 0; f < n; f++) for (let c = 0; c < n; c++) if (q.isDark(f, c)) g.fillRect((c + borde) * lado, (f + borde) * lado, lado, lado);
  $("qr-imagen").src = $("qr-bajar").href = lienzo.toDataURL("image/png");
  // Cartel tamaño carta, listo para imprimir
  const k = document.createElement("canvas"), W = 1240, H = 1754, c2 = k.getContext("2d");
  k.width = W; k.height = H;
  c2.fillStyle = "#12263F"; c2.fillRect(0, 0, W, H);
  c2.fillStyle = "#f2b632"; c2.fillRect(0, H - 250, W, 250);
  c2.textAlign = "center"; c2.fillStyle = "#fff";
  const escribe = (t, y, tam, peso) => {   // Si el texto no cabe, se achica.
    do { c2.font = peso + " " + tam + "px Inter, sans-serif"; tam -= 4; } while (c2.measureText(t).width > W - 160 && tam > 30);
    c2.fillText(t, W / 2, y);
  };
  escribe($("qr-nombre").value.trim() || "Tu negocio", 235, 124, 750);
  escribe("Escríbenos por WhatsApp", 345, 62, 500);
  c2.beginPath(); c2.roundRect(170, 430, 900, 900, 50); c2.fill();
  c2.imageSmoothingEnabled = false;
  c2.drawImage(lienzo, 205, 465, 830, 830);
  c2.fillStyle = "#12263F";
  escribe("Apunta la cámara de tu celular al código", H - 105, 54, 650);
  $("qr-cartel").src = $("qr-bajar-cartel").href = k.toDataURL("image/png");
}
{
  const $ = (id) => document.getElementById(id);
  $("qr-numero").addEventListener("input", pintarQR);
  $("qr-mensaje").addEventListener("input", pintarQR);
  $("qr-nombre").addEventListener("input", pintarQR);
  $("qr-copiar").addEventListener("click", () => copiar($("qr-enlace").textContent, "Enlace copiado."));
}

/* ---------- 4. Diagnóstico ---------- */
{
  const PUNTOS = [
    ["Mi negocio aparece en Google Maps", "Crea tu perfil gratis en Google Business para aparecer en Maps."],
    ["Mi horario en internet está actualizado", "Corrige tu horario en Google y en Facebook, también en días festivos."],
    ["Se pueden ver mis servicios sin preguntarme", "Publica una lista de lo que vendes o haces."],
    ["Se pueden ver mis precios o un precio desde", "Pon al menos un precio desde. Te ahorra contestar lo mismo cada día."],
    ["Pueden escribirme con un solo toque", "Usa un enlace de WhatsApp. Lo puedes hacer gratis en la pestaña QR y enlace."],
    ["Tengo fotos reales de mi negocio", "Toma cinco fotos con luz de día: fachada, interior y lo que más vendes."],
    ["Mi dirección se abre en el mapa", "Agrega el enlace de Google Maps, no solo la calle y el número."],
    ["Tengo una página que es mía", "Ten una página propia, para no depender solo de una red social."],
  ];
  const caja = document.getElementById("dx-puntos"), pasos = document.getElementById("dx-pasos");
  PUNTOS.forEach(([texto], i) => {
    const l = document.createElement("label"), c = document.createElement("input");
    c.type = "checkbox"; c.id = "dx-" + i; l.append(c, texto); caja.append(l);
  });
  const contar = () => {
    const faltan = PUNTOS.filter((_, i) => !document.getElementById("dx-" + i).checked), tiene = PUNTOS.length - faltan.length;
    document.getElementById("dx-total").textContent = tiene + " de " + PUNTOS.length;
    document.getElementById("dx-barra").style.width = tiene / PUNTOS.length * 100 + "%";
    document.getElementById("dx-titulo").textContent = faltan.length ? "Empieza por esto" : "Tienes los ocho puntos cubiertos";
    ponerMensaje(document.getElementById("dx-enviar"), "Hola, hice el diagnóstico de tu página y tengo " + tiene + " de " + PUNTOS.length + " puntos." + (faltan.length ? "\nMe falta: " + faltan.map(([t]) => t.charAt(0).toLowerCase() + t.slice(1)).join("; ") + "." : ""));
    pasos.replaceChildren(...faltan.slice(0, 3).map(([, p]) => { const li = document.createElement("li"); li.textContent = p; return li; }));
  };
  caja.addEventListener("change", contar);
  contar();
}

/* ---------- Horas perdidas ---------- */
const enPesos = (n) => "$" + n.toLocaleString("es-MX", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
const leerNumero = (campo) => { const n = Number(campo.value.replace(/[$,\s]/g, "")); return campo.value.trim() && Number.isFinite(n) && n >= 0 ? n : null; };
const renglones = (dl, filas) => dl.replaceChildren(...filas.map(([a, b]) => {
  const div = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
  dt.textContent = a; dd.textContent = b; div.append(dt, dd); return div;
}));
{
  const $ = (id) => document.getElementById(id);
  const pintar = () => {
    const horas = +$("h-horas").value, parte = +$("h-parte").value, pago = leerNumero($("h-pago"));
    $("h-horas-n").textContent = horas + (horas === 1 ? " hora" : " horas");
    $("h-parte-n").textContent = parte + "%";
    if (pago === null) { $("h-resumen").textContent = "Escribe cuánto vale una hora, solo con números."; $("h-cuentas").replaceChildren(); return; }
    const alAno = horas * 52, quita = alAno * parte / 100, dinero = Math.round(quita * pago);
    $("h-resumen").textContent = "Esa tarea te cuesta " + enPesos(alAno * pago) + " al año.";
    renglones($("h-cuentas"), [["Horas al año", alAno.toLocaleString("es-MX")], ["Horas que podrías quitar", Math.round(quita).toLocaleString("es-MX")], ["Lo que valen esas horas", enPesos(dinero)],
      ["Un sistema de $10,000 se paga en", dinero > 0 ? (() => { const m = Math.ceil(10000 / (dinero / 12)); return m > 36 ? "más de 3 años. Quizá te conviene un arreglo" : m + (m === 1 ? " mes" : " meses"); })() : "no se paga solo"]]);
    ponerMensaje($("h-enviar"), "Hola, tengo una tarea que me quita " + $("h-horas-n").textContent + " a la semana. Quiero saber si se puede automatizar. La tarea es: ");
  };
  $("p-horas").addEventListener("input", pintar);
  pintar();
}

/* ---------- Precio y ganancia ---------- */
{
  const $ = (id) => document.getElementById(id);
  const pintar = () => {
    const costo = leerNumero($("g-costo")), precio = leerNumero($("g-precio")), desc = +$("g-desc").value / 100;
    $("g-desc-n").textContent = $("g-desc").value + "%";
    if (costo === null || !precio) { $("g-resumen").textContent = "Escribe los dos precios, solo con números."; $("g-cuentas").replaceChildren(); return; }
    const neto = document.querySelector("[name=g-iva]:checked").value === "con" ? precio / 1.16 : precio;
    const final = neto * (1 - desc), gana = final - costo, r = (n) => Math.round(n * 100) / 100, tope = Math.floor((1 - costo / neto) * 1000) / 10;
    $("g-resumen").textContent = gana > 0.004 ? "Ganas " + enPesos(r(gana)) + " por pieza." : gana > -0.005 ? "No ganas ni pierdes." : "Pierdes " + enPesos(r(-gana)) + " por pieza.";
    renglones($("g-cuentas"), [["Recibes sin IVA, con el descuento", enPesos(r(final))], ["Te cuesta", enPesos(costo)], ["De cada $100 que recibes, ganas", final > 0 ? enPesos(r(gana / final * 100)) : "$0"],
      ["Descuento más grande sin perder", tope > 0 ? tope + "%" : "ninguno"], ["Precio sin descuento para ganar 30%", enPesos(r(costo / 0.7)) + " más IVA"]]);
  };
  $("p-margen").addEventListener("input", pintar);
  pintar();
}
