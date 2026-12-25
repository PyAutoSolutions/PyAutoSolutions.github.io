"use strict";
/* Demostraciones de sistemas. Todo corre en el navegador, con datos inventados, y nada se guarda ni se envía. */
const nuevoEl = (etiqueta, clase, texto) => { const e = document.createElement(etiqueta); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e; };

/* ---------- Tablero de ventas ---------- */
{
  const $ = (id) => document.getElementById(id);
  const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"], VENDEDORES = ["Rosa", "Iván", "Marta"], PRODUCTOS = ["Pintura", "Herramienta", "Plomería", "Eléctrico"];
  // Ventas inventadas con una regla fija, para que siempre salgan iguales.
  const filas = [];
  let semilla = 7;
  const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
  for (const ano of [2025, 2026]) MESES.forEach((_, m) => VENDEDORES.forEach((v, vi) => PRODUCTOS.forEach((p, pi) => {
    const piezas = Math.round((30 - pi * 5) * (1 + 0.28 * Math.sin((m + pi * 2) / 1.9)) * (1 - vi * 0.13) * (ano === 2026 ? 1.12 + (pi - 1) * 0.06 : 1) * (0.86 + azar() * 0.28));
    filas.push({ ano, m, v, p, piezas, total: piezas * [420, 310, 265, 190][pi] });
  })));
  const opciones = (sel, lista, todos) => sel.replaceChildren(new Option(todos, ""), ...lista.map((x) => new Option(x, x)));
  opciones($("t-vendedor"), VENDEDORES, "Todos"); opciones($("t-producto"), PRODUCTOS, "Todos");
  const suma = (l, k) => l.reduce((a, b) => a + b[k], 0);
  const barras = new Map();
  // Cada barra se conserva entre filtros, para que crezca o baje en vez de parpadear.
  const barra = (caja, llave, nombre) => {
    if (barras.has(llave)) return barras.get(llave);
    const b = nuevoEl("div", "t-barra"), antes = nuevoEl("i", "antes"), hoy = nuevoEl("i"), n = nuevoEl("span", "", nombre), val = nuevoEl("b");
    b.tabIndex = 0; b.append(antes, hoy, val, n); caja.append(b);
    barras.set(llave, { b, antes, hoy, val });
    return barras.get(llave);
  };
  const pintar = () => {
    const n = +$("t-periodo").value, v = $("t-vendedor").value, p = $("t-producto").value;
    const base = filas.filter((f) => f.m >= 12 - n && (!v || f.v === v) && (!p || f.p === p)), hoy = base.filter((f) => f.ano === 2026), antes = base.filter((f) => f.ano === 2025);
    const t = suma(hoy, "total"), ta = suma(antes, "total"), pz = suma(hoy, "piezas"), cambio = (a, b) => { const c = Math.round((a / b - 1) * 1000) / 10; return (c >= 0 ? "subió " : "bajó ") + Math.abs(c) + "%"; };
    const mejor = (llave) => [...new Set(hoy.map((f) => f[llave]))].map((x) => [x, suma(hoy.filter((f) => f[llave] === x), "total")]).sort((a, b) => b[1] - a[1])[0];
    $("t-cifras").replaceChildren(...[["Ventas", pesos(t), cambio(t, ta) + " contra 2025"], ["Piezas", pz.toLocaleString("es-MX"), cambio(pz, suma(antes, "piezas")) + " contra 2025"], ["Venta por mes", pesos(Math.round(t / n)), "promedio"], v ? ["Lo que más vende", mejor("p")[0], pesos(mejor("p")[1])] : ["Quien más vende", mejor("v")[0], pesos(mejor("v")[1])]].map(([a, b, c]) => {
      const d = nuevoEl("div"), dd = nuevoEl("dd", "", b); d.append(nuevoEl("dt", "", a), dd, nuevoEl("dd", "t-nota", c)); return d;
    }));
    const porMes = MESES.map((_, m) => [suma(hoy.filter((f) => f.m === m), "total"), suma(antes.filter((f) => f.m === m), "total")]), top = Math.max(...porMes.flat());
    MESES.forEach((nombre, m) => {
      const x = barra($("t-meses"), "m" + m, nombre), [a, b] = porMes[m];
      x.b.hidden = m < 12 - n;
      x.hoy.style.transform = "scaleY(" + a / top + ")"; x.antes.style.transform = "scaleY(" + b / top + ")";
      x.val.textContent = Math.round(a / 1000);
      x.b.setAttribute("aria-label", nombre + ": " + pesos(a) + " en 2026, " + pesos(b) + " en 2025");
      x.b.dataset.globo = nombre + " 2026: " + pesos(a) + "\n" + nombre + " 2025: " + pesos(b);
    });
    const porProd = PRODUCTOS.map((x) => suma(hoy.filter((f) => f.p === x), "total")), tp = Math.max(...porProd);
    PRODUCTOS.forEach((x, i) => {
      const q = barra($("t-productos"), "p" + x, x);
      q.b.hidden = !porProd[i];
      q.hoy.style.transform = "scaleX(" + porProd[i] / tp + ")";
      q.val.textContent = pesos(porProd[i]);
      q.b.setAttribute("aria-label", x + ": " + pesos(porProd[i]));
    });
    const tabla = $("t-tabla"); tabla.replaceChildren();
    const cab = tabla.insertRow(); ["Mes", "2026", "2025"].forEach((c) => cab.append(nuevoEl("th", "", c)));
    porMes.forEach(([a, b], m) => { if (m < 12 - n) return; const tr = tabla.insertRow(); [MESES[m], pesos(a), pesos(b)].forEach((c) => tr.append(nuevoEl("td", "", c))); });
  };
  $("tablero").addEventListener("change", pintar);
  pintar();
}

/* ---------- Inventario ---------- */
const bodega = { piezas: [{ n: "Aceite 1 L", precio: 145, hay: 6, tope: 6, min: 2 }, { n: "Bujía", precio: 68, hay: 5, tope: 6, min: 2 }, { n: "Filtro de aire", precio: 190, hay: 4, tope: 6, min: 2 }, { n: "Foco delantero", precio: 95, hay: 1, tope: 6, min: 2 }], escena: null };
{
  const $ = (id) => document.getElementById(id), P = bodega.piezas;
  let ventas = 0;
  const anotar = (t) => {
    const li = nuevoEl("li"), hora = nuevoEl("time", "", new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }));
    li.append(hora, nuevoEl("span", "", t)); $("i-eventos").prepend(li);
    while ($("i-eventos").children.length > 5) $("i-eventos").lastChild.remove();
  };
  const filas = P.map((p, i) => {
    const li = nuevoEl("li"), t = nuevoEl("div"), e = nuevoEl("span"), b = nuevoEl("button", "boton chico marino-b", "Vender");
    b.type = "button"; b.setAttribute("aria-label", "Vender " + p.n);
    t.append(nuevoEl("strong", "", p.n), e); li.append(t, b); $("i-piezas").append(li);
    b.addEventListener("click", () => { if (vender(i)) { anotar("Se vendió: " + p.n + ", " + pesos(p.precio)); if (window.sonar) sonar([880, 1320]); } });
    return { li, e, b };
  });
  // La regla que evita vender dos veces: primero se revisa y se aparta, después se cobra.
  function vender(i) {
    if (P[i].hay < 1) return false;
    P[i].hay--; ventas++;
    if (bodega.escena) bodega.escena.quita(i);
    pintar();
    return true;
  }
  const pintar = () => P.forEach((p, i) => {
    const f = filas[i];
    f.e.textContent = p.hay === 0 ? "Agotado" : p.hay <= p.min ? "Quedan " + p.hay + ". Toca pedir" : "Quedan " + p.hay;
    f.li.dataset.estado = p.hay === 0 ? "agotado" : p.hay <= p.min ? "poco" : "bien";
    f.b.disabled = p.hay === 0;
  });
  $("i-dos").addEventListener("click", () => {
    // Se busca la pieza con menos existencias y se intenta venderla más veces de las que hay.
    let i = P.findIndex((p) => p.hay === 1);
    if (i < 0) { i = 3; while (P[i].hay > 1) vender(i); if (P[i].hay === 0) { P[i].hay = 1; if (bodega.escena) bodega.escena.pon(i, 1); } }
    const uno = vender(i), dos = vender(i);
    anotar((dos ? "Vendida dos veces: " : "Segundo cliente: ya no hay ") + P[i].n.toLowerCase() + ". No se le cobró");
    anotar((uno ? "Primer cliente: se llevó " : "No se vendió ") + P[i].n.toLowerCase());
    if (window.sonar) sonar([880, 1320, 300]);
    pintar();
  });
  $("i-surtir").addEventListener("click", () => {
    P.forEach((p, i) => { if (bodega.escena && p.hay < p.tope) bodega.escena.pon(i, p.tope - p.hay); p.hay = p.tope; });
    anotar("Llegó mercancía. Anaquel lleno"); pintar();
  });
  pintar();
  anotar("Empieza el día con " + P.reduce((a, p) => a + p.hay, 0) + " piezas");
}

/* ---------- Citas ---------- */
{
  const $ = (id) => document.getElementById(id);
  const HORAS = ["10:00", "11:00", "12:00", "13:00", "16:00", "17:00", "18:00"], dias = [];
  for (let d = new Date(Date.now() + 864e5); dias.length < 5; d = new Date(+d + 864e5)) if (d.getDay() !== 0) dias.push(d);
  const clave = (d, h) => d + "|" + h, nombreDia = (d, largo) => new Intl.DateTimeFormat("es-MX", { weekday: largo ? "long" : "short", day: "numeric" }).format(dias[d]);
  const agenda = new Map([[clave(0, "11:00"), "Tinte, Laura"], [clave(0, "16:00"), "Corte, Beto"], [clave(1, "10:00"), "Peinado, Sofía"], [clave(1, "12:00"), "Corte, Raúl"], [clave(2, "17:00"), "Tinte, Nora"]]);
  let dia = 0, hora = null, mueve = null;
  const decir = (t) => { $("ci-aviso").textContent = t; };
  const pintar = () => {
    $("ci-dias").replaceChildren(...dias.map((_, i) => { const b = nuevoEl("button", "", nombreDia(i)); b.type = "button"; b.setAttribute("aria-pressed", i === dia); b.addEventListener("click", () => { dia = i; hora = null; pintar(); $("ci-dias").children[i].focus(); }); return b; }));
    $("ci-horas").replaceChildren(...HORAS.map((h, i) => {
      const ocupada = agenda.has(clave(dia, h)), b = nuevoEl("button", ocupada ? "ocupada" : "", h);
      b.type = "button"; b.setAttribute("aria-pressed", h === hora);
      if (ocupada) { b.setAttribute("aria-label", h + ", ocupada"); b.append(nuevoEl("small", "", "ocupada")); }
      b.addEventListener("click", () => {
        if (ocupada) { decir("Las " + h + " del " + nombreDia(dia, true) + " ya están apartadas. Elige otra."); if (window.sonar) sonar([300]); return; }
        hora = h; decir(""); pintar(); $("ci-horas").children[i].focus();
      });
      return b;
    }));
    $("ci-apartar").textContent = mueve ? "Mover aquí" : "Apartar";
    const orden = [...agenda].sort((a, b) => { const [d1, h1] = a[0].split("|"), [d2, h2] = b[0].split("|"); return d1 - d2 || h1.localeCompare(h2); });
    $("ci-agenda").replaceChildren(...orden.map(([k, t]) => {
      const [d, h] = k.split("|"), li = nuevoEl("li"), caja = nuevoEl("div"), m = nuevoEl("button", "texto-b", mueve === k ? "No mover" : "Mover"), c = nuevoEl("button", "texto-b", "Cancelar");
      if (mueve === k) li.className = "moviendo";
      m.type = c.type = "button"; m.setAttribute("aria-label", "Mover " + t); c.setAttribute("aria-label", "Cancelar " + t);
      m.addEventListener("click", () => { mueve = mueve === k ? null : k; decir(mueve ? "Elige la nueva hora para " + t + "." : ""); pintar(); });
      c.addEventListener("click", () => { agenda.delete(k); if (mueve === k) mueve = null; decir("Cita cancelada. Esa hora quedó libre."); pintar(); });
      caja.append(nuevoEl("strong", "", nombreDia(d, true) + ", " + h), nuevoEl("span", "", t)); li.append(caja, m, c); return li;
    }));
    if (!agenda.size) $("ci-agenda").append(nuevoEl("li", "", "No hay citas."));
  };
  $("ci-apartar").addEventListener("click", () => {
    if (!hora) return decir("Primero elige una hora libre.");
    const k = clave(dia, hora);
    if (agenda.has(k)) return decir("Esa hora se acaba de ocupar.");
    if (mueve) { agenda.set(k, agenda.get(mueve)); agenda.delete(mueve); mueve = null; decir("Cita movida al " + nombreDia(dia, true) + ", " + hora + "."); }
    else { agenda.set(k, $("ci-servicio").value + ", tú"); decir("Listo. Tu cita quedó el " + nombreDia(dia, true) + " a las " + hora + "."); }
    if (window.sonar) sonar([660, 990]);
    hora = null; pintar();
  });
  pintar();
}

/* ---------- Cotizador con límite de ganancia ---------- */
{
  const $ = (id) => document.getElementById(id), MINIMO = 0.2;
  const partidas = [{ n: "Ventana de 1.20 m", precio: 1850, costo: 1240, c: 3 }, { n: "Puerta de baño", precio: 2900, costo: 2050, c: 1 }, { n: "Instalación", precio: 650, costo: 380, c: 2 }];
  const r2 = (n) => Math.round(n * 100) / 100, dinero = (n) => "$" + n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  let cuenta = {};
  partidas.forEach((p) => {
    const li = nuevoEl("li"), t = nuevoEl("div"), caja = nuevoEl("div", "mas"), n = nuevoEl("output", "", p.c);
    t.append(nuevoEl("strong", "", p.n), nuevoEl("span", "", dinero(p.precio)));
    [["−", -1, "Quitar "], ["+", 1, "Agregar "]].forEach(([s, d, q]) => { const b = nuevoEl("button", "", s); b.type = "button"; b.setAttribute("aria-label", q + p.n); b.addEventListener("click", () => { p.c = Math.max(0, Math.min(20, p.c + d)); n.textContent = p.c; pintar(); }); caja.append(b); });
    caja.insertBefore(n, caja.lastChild); li.append(t, caja); $("q-partidas").append(li);
  });
  const pintar = () => {
    const pide = +$("q-desc").value / 100, bruto = partidas.reduce((a, p) => a + p.c * p.precio, 0), costo = partidas.reduce((a, p) => a + p.c * p.costo, 0);
    // El descuento más alto que todavía deja 20% de ganancia sobre la venta.
    const tope = bruto ? Math.max(0, 1 - costo / (1 - MINIMO) / bruto) : 0, d = Math.min(pide, Math.floor(tope * 1000) / 1000), sub = r2(bruto * (1 - d)), iva = r2(sub * 0.16);
    cuenta = { bruto, d, desc: r2(bruto - sub), sub, iva, total: r2(sub + iva), gana: sub ? (sub - costo) / sub : 0 };
    $("q-desc-n").textContent = $("q-desc").value + "%";
    const frena = pide > d + 1e-9 && bruto > 0;
    $("q-aviso").textContent = !bruto ? "Agrega algo para cotizar." : frena ? "Hasta aquí: con " + $("q-desc").value + "% ganarías menos de 20%. Se aplicó " + r2(d * 100) + "%." : "Tu ganancia es de " + r2(cuenta.gana * 100) + "% de la venta.";
    $("q-aviso").dataset.frena = frena;
    $("q-folio").textContent = "Folio de ejemplo 0127";
    renglones($("q-cuentas"), [...partidas.filter((p) => p.c).map((p) => [p.c + " × " + p.n, dinero(p.c * p.precio)]), ["Descuento " + r2(d * 100) + "%", "−" + dinero(cuenta.desc)], ["Subtotal", dinero(sub)], ["IVA 16%", dinero(iva)], ["Total", dinero(cuenta.total)]]);
    $("q-pdf").disabled = !bruto;
  };
  // Un PDF hecho a mano, sin programas externos. Las letras van en WinAnsi, que sí trae acentos.
  const hacerPDF = (lineas) => {
    const esc = (t) => [...t.replace(/−/g, "-")].map((c) => { const n = c.charCodeAt(0); return "()\\".includes(c) ? "\\" + c : n > 126 ? "\\" + (n < 256 ? n : 63).toString(8).padStart(3, "0") : c; }).join("");
    const ancho = (t, tam) => [...t].reduce((a, c) => a + (/[.,: ]/.test(c) ? 0.278 : c === "$" || /\d/.test(c) ? 0.556 : /[−-]/.test(c) ? 0.333 : 0.56), 0) * tam;
    let hoja = "0.071 0.149 0.247 rg 0 752 612 40 re f\n0.95 0.70 0.20 rg 0 748 612 4 re f\n";
    lineas.forEach(([x, y, tam, negrita, texto, derecha, blanco]) => { hoja += "BT " + (blanco ? "1 1 1" : "0.071 0.149 0.247") + " rg /F" + (negrita ? 2 : 1) + " " + tam + " Tf " + (derecha ? (x - ancho(texto, tam)).toFixed(1) : x) + " " + y + " Td (" + esc(texto) + ") Tj ET\n"; });
    const partes = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>", "<< /Length " + hoja.length + " >>\nstream\n" + hoja + "endstream", ...["Helvetica", "Helvetica-Bold"].map((f) => "<< /Type /Font /Subtype /Type1 /BaseFont /" + f + " /Encoding /WinAnsiEncoding >>")];
    let doc = "%PDF-1.4\n"; const lugar = [];
    partes.forEach((p, i) => { lugar.push(doc.length); doc += i + 1 + " 0 obj\n" + p + "\nendobj\n"; });
    const x = doc.length;
    doc += "xref\n0 " + (partes.length + 1) + "\n0000000000 65535 f \n" + lugar.map((l) => String(l).padStart(10, "0") + " 00000 n \n").join("") + "trailer << /Size " + (partes.length + 1) + " /Root 1 0 R >>\nstartxref\n" + x + "\n%%EOF";
    return new Blob([doc], { type: "application/pdf" });
  };
  $("q-pdf").addEventListener("click", () => {
    const hoy = new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(new Date()), L = [[50, 766, 15, true, "Vidrios Laguna", false, true], [562, 767, 10, false, "Negocio inventado, solo es un ejemplo", true, true], [50, 706, 22, true, "Cotización 0127"], [50, 686, 11, false, hoy]];
    let y = 640;
    partidas.filter((p) => p.c).forEach((p) => { L.push([50, y, 12, false, p.c + " x " + p.n], [562, y, 12, false, dinero(p.c * p.precio), true]); y -= 24; });
    y -= 12;
    [["Descuento " + r2(cuenta.d * 100) + "%", "-" + dinero(cuenta.desc)], ["Subtotal", dinero(cuenta.sub)], ["IVA 16%", dinero(cuenta.iva)]].forEach(([a, b]) => { L.push([340, y, 12, false, a], [562, y, 12, false, b, true]); y -= 22; });
    L.push([340, y - 8, 16, true, "Total"], [562, y - 8, 16, true, dinero(cuenta.total), true], [50, 60, 10, false, "Hecho con la demostración de pyautosolutions.github.io"]);
    const a = document.createElement("a"), u = URL.createObjectURL(hacerPDF(L));
    a.href = u; a.download = "cotizacion-ejemplo.pdf"; a.click();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
    avisoCorto("PDF listo en tus descargas.");
  });
  $("q-desc").addEventListener("input", pintar);
  pintar();
}

/* ---------- Cobranza ---------- */
{
  const $ = (id) => document.getElementById(id);
  let deudas = [["Abarrotes Nube", 4800, 47, "A-118"], ["Taller Norte", 12600, 33, "A-124"], ["Café Colibrí", 2350, 18, "A-131"], ["Papelería Lince", 6900, 9, "A-137"], ["Fonda Jade", 1780, -4, "A-142"]].map(([n, m, d, f]) => ({ n, m, d, f }));
  const TRAMOS = [["Más de 30 días", (d) => d > 30], ["De 1 a 30 días", (d) => d > 0 && d <= 30], ["Todavía a tiempo", (d) => d <= 0]];
  let vista = deudas[0];
  const cuando = (d) => (d > 0 ? d + (d === 1 ? " día" : " días") + " de atraso" : "vence en " + -d + (d === -1 ? " día" : " días"));
  const pintar = () => {
    const total = deudas.reduce((a, x) => a + x.m, 0);
    $("co-barras").replaceChildren(...TRAMOS.map(([t, es]) => { const s = deudas.filter((x) => es(x.d)).reduce((a, x) => a + x.m, 0), d = nuevoEl("div"), i = nuevoEl("i"); i.style.transform = "scaleX(" + (total ? s / total : 0) + ")"; d.append(nuevoEl("span", "", t), i, nuevoEl("b", "", pesos(s))); return d; }));
    $("co-lista").replaceChildren(...deudas.map((x) => {
      const li = nuevoEl("li"), b = nuevoEl("button"); b.type = "button"; b.setAttribute("aria-pressed", x === vista); b.dataset.tarde = x.d > 30 ? "mucho" : x.d > 0 ? "poco" : "no";
      const c = nuevoEl("span"); c.append(nuevoEl("strong", "", x.n), nuevoEl("small", "", cuando(x.d))); b.append(c, nuevoEl("b", "", pesos(x.m)));
      b.addEventListener("click", () => { vista = x; pintar(); $("co-lista").children[deudas.indexOf(x)].firstChild.focus(); }); li.append(b); return li;
    }));
    const hay = !!vista;
    $("co-titulo").textContent = hay ? "Recordatorio para " + vista.n : "Nadie te debe";
    $("co-texto").textContent = !hay ? "Se cobraron todas las facturas de la demostración." : vista.d > 30 ? "Hola. La factura " + vista.f + " por " + pesos(vista.m) + " tiene " + vista.d + " días de atraso. ¿Me confirmas qué día podemos registrar el pago? Si ya lo hiciste, mándame el comprobante y la cierro." : vista.d > 0 ? "Hola. Te recuerdo la factura " + vista.f + " por " + pesos(vista.m) + ", que venció hace " + vista.d + " días. ¿Me ayudas con la fecha de pago? Gracias." : "Hola. La factura " + vista.f + " por " + pesos(vista.m) + " vence en " + -vista.d + " días. Te aviso con tiempo. Gracias.";
    $("co-copiar").disabled = $("co-pagar").disabled = !hay;
  };
  $("co-copiar").addEventListener("click", () => copiar($("co-texto").textContent, "Recordatorio copiado."));
  $("co-pagar").addEventListener("click", () => { deudas = deudas.filter((x) => x !== vista); vista = deudas[0]; if (window.sonar) sonar([880, 1174, 1568]); pintar(); });
  pintar();
}

/* ---------- 120 ventas por 50 piezas ---------- */
{
  const $ = (id) => document.getElementById(id), lienzo = $("f-lienzo"), x = lienzo.getContext("2d"), N = 120, PIEZAS = 50;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w = 0, h = 0, puntos = [], inicio = 0, cuadro = 0, ya = false;
  const medir = () => { const k = Math.min(devicePixelRatio || 1, 2); w = lienzo.clientWidth; h = lienzo.clientHeight; lienzo.width = w * k; lienzo.height = h * k; x.setTransform(k, 0, 0, k, 0, 0); };
  // Todos llegan juntos, pero el sistema los atiende uno por uno. Los primeros 50 se llevan pieza.
  const preparar = () => {
    const turno = Array.from({ length: N }, (_, i) => i);
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [turno[i], turno[j]] = [turno[j], turno[i]]; }
    let quedan = PIEZAS;
    const gana = new Map(turno.map((q) => [q, quedan > 0 ? (quedan--, true) : false])), lugar = new Map(turno.map((q, i) => [q, i]));
    puntos = Array.from({ length: N }, (_, i) => ({ y: Math.random(), v: 0.75 + Math.random() * 0.5, t: 0.55 + lugar.get(i) * 0.03, si: gana.get(i), n: lugar.get(i), f: Math.random() * 6 }));
  };
  const suave = (a) => { const t = Math.max(0, Math.min(1, a)); return t * t * (3 - 2 * t); };
  const dibujar = (t) => {
    x.clearRect(0, 0, w, h);
    const r = Math.max(3.4, Math.min(7, w / 150)), cx = w * 0.47, cy = h / 2, col = w < 600 ? 5 : 10, paso = r * 2.75, bx = w - paso * col - 8, by = cy - (paso * (PIEZAS / col - 1)) / 2;
    x.fillStyle = "#ffffff14"; x.fillRect(cx - 1, h * 0.08, 2, h * 0.84);
    x.lineWidth = 1.2; x.strokeStyle = "#ffffff40";
    for (let i = 0; i < PIEZAS; i++) { x.beginPath(); x.arc(bx + (i % col) * paso, by + Math.floor(i / col) * paso, r, 0, 6.29); x.stroke(); }
    let si = 0, no = 0;
    for (const p of puntos) {
      const llega = suave(t * p.v / 0.6), x0 = -20 + (w * 0.06 + (p.n % 14) * w * 0.024) * llega + 20 * llega, y0 = h * (0.1 + p.y * 0.8) + Math.sin(t * 5 + p.f) * 3;
      const a = suave((t - p.t) / 0.4), b = suave((t - p.t - 0.4) / 0.55);
      let px = x0 + (cx - x0) * a, py = y0 + (cy - y0) * a;
      if (b > 0 && p.si) { px = cx + (bx + (p.n % col) * paso - cx) * b; py = cy + (by + Math.floor(p.n / col) * paso - cy) * b - Math.sin(Math.PI * b) * 26; }
      if (b > 0 && !p.si) { px = cx - (cx * 0.35 + (p.n % 9) * 9) * b; py = cy + (h * 0.62) * b * b + (p.y - 0.5) * 60 * b; }
      if (t > p.t + 0.4) p.si ? si++ : no++;
      x.globalAlpha = b > 0 && !p.si ? Math.max(0, 1 - b) : Math.min(1, llega * 2);
      x.fillStyle = t > p.t + 0.4 ? (p.si ? "#f2b632" : "#ef8f9c") : "#dbe5f0";
      x.beginPath(); x.arc(px, py, r, 0, 6.29); x.fill();
    }
    x.globalAlpha = 1;
    $("f-si").textContent = si; $("f-no").textContent = no; $("f-quedan").textContent = PIEZAS - si;
    return si + no < N;
  };
  const correr = () => {
    cancelAnimationFrame(cuadro); medir(); preparar();
    if (quieto) { dibujar(99); return; }
    inicio = performance.now();
    const paso = (a) => { if (dibujar((a - inicio) / 1000) || a - inicio < 6200) cuadro = requestAnimationFrame(paso); };
    cuadro = requestAnimationFrame(paso);
  };
  $("f-otra").addEventListener("click", correr);
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !ya) { ya = true; correr(); } }, { threshold: 0.35 }).observe(lienzo);
  addEventListener("resize", () => { if (ya && lienzo.clientWidth !== w) { medir(); dibujar(99); } });
}
