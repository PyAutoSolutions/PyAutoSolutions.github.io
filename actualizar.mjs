// Copia los servicios de servicios.js al HTML: la lista, el cotizador y los datos para Google.
// Uso: node actualizar.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const { SERVICIOS, renglonHTML, casillaHTML } = createRequire(import.meta.url)("./servicios.js");
let html = readFileSync(new URL("index.html", import.meta.url), "utf8");
const poner = (marca, texto) => {
  const a = `<!--${marca}-->`, b = `<!--/${marca}-->`, i = html.indexOf(a), j = html.indexOf(b);
  if (i < 0 || j < 0) throw new Error("No encuentro la marca " + marca);
  html = html.slice(0, i + a.length) + texto + html.slice(j);
};
poner("catalogo", SERVICIOS.map(renglonHTML).join("\n"));
for (const n of ["arreglo", "pagina", "sistema"]) poner("cot-" + n, SERVICIOS.filter((s) => s.nivel === n).map(casillaHTML).join(""));
const url = "https://pyautosolutions.github.io/";
poner("datos", '<script type="application/ld+json">' + JSON.stringify({
  "@context": "https://schema.org", "@type": "ProfessionalService", name: "PyAutoSolutions", url, image: url + "img/compartir.png", email: "pyautosolutions@gmail.com",
  areaServed: { "@type": "Country", name: "México" }, priceRange: "$150 a $10,000 MXN", sameAs: ["https://www.facebook.com/profile.php?id=61598090516358", "https://github.com/PyAutoSolutions"],
  hasOfferCatalog: { "@type": "OfferCatalog", name: "Servicios", itemListElement: SERVICIOS.map((s) => ({
    "@type": "Offer", url: url + "#servicio-" + s.id, priceCurrency: "MXN",
    ...(s.desde ? { priceSpecification: { "@type": "PriceSpecification", minPrice: s.precio, priceCurrency: "MXN" } } : { price: s.precio }),
    itemOffered: { "@type": "Service", name: s.nombre, description: s.problema + " " + s.incluye },
  })) },
}) + "</script>");
writeFileSync(new URL("index.html", import.meta.url), html);
console.log("Listo:", SERVICIOS.length, "servicios.");
