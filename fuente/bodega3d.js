// Anaquel de la demostración de inventario. Las existencias las lleva demos.js; aquí solo se mueven las cajas.
import {
  AgXToneMapping, AmbientLight, CanvasTexture, DirectionalLight, EquirectangularReflectionMapping, Group, Mesh, MeshStandardMaterial, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster, Scene, SphereGeometry, SpotLight, SRGBColorSpace, Timer, Vector2, WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const PISOS = [0.1536, 0.7156, 1.2776, 1.8396];

export async function iniciar(lienzo, { piezas, alTocar, quieto }) {
  const render = new WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: "low-power" });
  render.toneMapping = AgXToneMapping;
  render.toneMappingExposure = 1.55;
  render.outputColorSpace = SRGBColorSpace;
  render.shadowMap.enabled = true;
  render.shadowMap.type = PCFShadowMap;
  let calidad = Math.min(devicePixelRatio || 1, 1.75);
  const escena = new Scene(), camara = new PerspectiveCamera(38, 1, 0.1, 20);
  const [cielo, modelo] = await Promise.all([new HDRLoader().loadAsync("modelos/cielo.hdr"), new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("modelos/bodega.glb")]);
  cielo.mapping = EquirectangularReflectionMapping;
  const pm = new PMREMGenerator(render);
  escena.environment = pm.fromEquirectangular(cielo).texture;
  escena.environmentIntensity = 0.42;
  cielo.dispose(); pm.dispose();

  const sol = new DirectionalLight("#ffe4bf", 2.7);
  sol.position.set(-2.3, 3.4, 3);
  sol.target.position.set(0, 0.9, 0);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1536, 1536);
  Object.assign(sol.shadow.camera, { left: -1.9, right: 1.9, top: 1.8, bottom: -1.6, near: 1, far: 8 });
  sol.shadow.normalBias = 0.012;
  sol.shadow.radius = 3;
  const foco = new SpotLight("#ffbf78", 9, 4, 0.95, 0.7, 1.7);
  foco.position.set(0.93, 1.5, 0.05);
  foco.target.position.set(0.93, 0, 0.05);
  escena.add(sol, sol.target, foco, foco.target, new AmbientLight("#fff3e2", 0.22), modelo.scene);
  modelo.scene.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = !/muro|piso/.test(o.name); } });
  modelo.scene.getObjectByName("muro").material.color.set("#dfe9ec");
  const franja = new Mesh(new PlaneGeometry(8, 0.92), modelo.scene.getObjectByName("piso").material.clone());
  franja.material.color.set("#4d97ad");
  franja.position.set(0, 0.46, -0.547);
  franja.receiveShadow = true;
  escena.add(franja);
  const caja = modelo.scene.getObjectByName("caja");
  caja.removeFromParent();

  // Etiqueta con el nombre y un código de barras inventado
  const etiqueta = (t, n) => {
    const c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = 256; c.height = 128;
    x.fillStyle = "#fbfaf5"; x.fillRect(0, 0, 256, 128);
    x.fillStyle = "#f2b632"; x.fillRect(0, 0, 256, 16);
    x.fillStyle = "#12263f"; x.font = "700 34px Inter, sans-serif"; x.textAlign = "center"; x.fillText(t, 128, 58, 236);
    let a = 28; for (let i = 0; a < 226; i++) { const g = 2 + ((i * 7 + n * 5) % 5); if (i % 2 === 0) x.fillRect(a, 74, g, 38); a += g; }
    const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 4;
    return new MeshStandardMaterial({ map: tex, roughness: 0.7 });
  };
  const geoE = new PlaneGeometry(0.2, 0.1), piloto = new SphereGeometry(0.013, 20, 14);
  const filas = piezas.map((p, i) => {
    const luz = new Mesh(piloto, new MeshStandardMaterial({ color: "#222", emissive: "#f2b632", emissiveIntensity: 0, roughness: 0.3 }));
    luz.position.set(0.535, PISOS[i] - 0.022, 0.285);
    escena.add(luz);
    return { mat: etiqueta(p.n, i + 1), cajas: [], luz };
  });
  const lugar = (f, i) => [(i % 3) * 0.335 - 0.335, PISOS[f] + Math.floor(i / 3) * 0.272, 0.02];
  const crear = (f, i) => {
    const g = new Group(), c = caja.clone(), e = new Mesh(geoE, filas[f].mat);
    e.position.set(0.0, 0.15, 0.239);
    e.receiveShadow = true;
    g.add(c, e);
    g.position.set(...lugar(f, i));
    g.rotation.y = Math.sin(f * 7 + i * 13) * 0.05;
    g.userData = { f };
    escena.add(g);
    return g;
  };
  const sueltas = [];   // Cajas en movimiento: [grupo, tiempo, tipo, desde]
  piezas.forEach((p, f) => { for (let i = 0; i < p.hay; i++) filas[f].cajas.push(crear(f, i)); });

  let angulo = 0, arrastre = 0, puntero = 0, lejos = 4;
  const medir = () => {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    if (!w || !h) return;
    render.setPixelRatio(calidad); render.setSize(w, h, false);
    camara.aspect = w / h;
    lejos = Math.max(3.5, 1.62 / Math.tan((camara.fov * Math.PI) / 360) / camara.aspect * 0.72);
    camara.updateProjectionMatrix();
    if (!vivo) pinta();
  };
  let vivo = false, cuadros = 0, suma = 0, baja = 0;
  const reloj = new Timer();
  const pinta = () => {
    reloj.update();
    const dt = Math.min(0.05, reloj.getDelta()), t = reloj.getElapsed();
    const meta = Math.max(-0.55, Math.min(0.55, arrastre + puntero * 0.1 + (quieto ? 0 : Math.sin(t * 0.4) * 0.05)));
    angulo += (meta - angulo) * Math.min(1, dt * 5);
    camara.position.set(Math.sin(angulo) * lejos, 1.45, Math.cos(angulo) * lejos);
    camara.lookAt(0, 1.06, 0);
    for (let k = sueltas.length - 1; k >= 0; k--) {
      const s = sueltas[k], [g, , tipo, d] = s;
      s[1] += dt / (tipo === "sale" ? 1.05 : 0.7);
      const a = Math.min(1, s[1]);
      if (a <= 0) { g.visible = false; continue; }
      g.visible = true;
      if (tipo === "sale") {
        // Primero se desliza hacia afuera y luego se va hacia quien la compró.
        const u = Math.min(1, a / 0.4), v = Math.max(0, (a - 0.4) / 0.6);
        g.position.set(d[0] + v * v * 0.9, d[1] + Math.sin(v * Math.PI) * 0.16 - v * v * 0.5, d[2] + (1 - (1 - u) ** 3) * 0.55 + v * v * 3.1);
        g.rotation.y = v * 0.9; g.rotation.x = v * 0.25;
        if (a >= 1) { g.removeFromParent(); sueltas.splice(k, 1); }
      } else {
        const u = 1 - (1 - a) ** 3;
        g.position.set(d[0], d[1] + (1 - u) * 0.1, d[2] + (1 - u) * 1.3);
        if (a >= 1) { g.position.set(...d); sueltas.splice(k, 1); }
      }
    }
    piezas.forEach((p, f) => {
      const m = filas[f].luz.material, vacio = p.hay === 0;
      m.emissive.set(vacio ? "#ff3b2a" : "#ffb52e");
      m.emissiveIntensity = p.hay > p.min ? 0 : 2.5 + (quieto ? 0 : Math.sin(t * (vacio ? 9 : 4)) * 1.6);
    });
    render.render(escena, camara);
    if (vivo) {
      cuadros++; suma += dt;
      if (cuadros === 45) {
        const fps = cuadros / suma; cuadros = suma = 0;
        if (fps < 30 && calidad > 0.75) { calidad = Math.max(0.75, calidad * 0.75); medir(); }
        else if (fps < 24 && baja++ === 1) sol.castShadow = false;
      }
    }
  };
  const bucle = () => { if (vivo) { pinta(); requestAnimationFrame(bucle); } };
  const rayo = new Raycaster(), punto = new Vector2();
  const buscar = (e) => {
    const r = lienzo.getBoundingClientRect();
    punto.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayo.setFromCamera(punto, camara);
    const t = rayo.intersectObjects(filas.flatMap((f) => f.cajas), true)[0];
    return t ? t.object.parent.userData.f ?? t.object.parent.parent.userData.f : -1;
  };
  let agarre = null, movio = false;
  lienzo.addEventListener("click", (e) => { if (movio) return; const f = buscar(e); if (f >= 0) alTocar(f); });
  lienzo.addEventListener("pointerdown", (e) => { agarre = { x: e.clientX, a: arrastre }; movio = false; });
  addEventListener("pointerup", () => { agarre = null; });
  lienzo.addEventListener("pointercancel", () => { agarre = null; });
  lienzo.addEventListener("pointermove", (e) => {
    if (agarre) {
      const dx = e.clientX - agarre.x;
      if (Math.abs(dx) > 7) movio = true;
      if (movio) arrastre = Math.max(-0.5, Math.min(0.5, agarre.a - (dx / lienzo.clientWidth) * 1.5));
    } else if (e.pointerType === "mouse") { puntero = (e.offsetX / lienzo.clientWidth) * 2 - 1; lienzo.style.cursor = buscar(e) >= 0 ? "pointer" : "grab"; }
  });
  new ResizeObserver(medir).observe(lienzo);
  medir(); pinta();
  return {
    seguir(si) { if (si === vivo) return; vivo = si; cuadros = suma = 0; if (si) { reloj.update(); requestAnimationFrame(bucle); } },
    quita(f) {
      const g = filas[f].cajas.pop();
      if (!g) return;
      if (quieto) g.removeFromParent(); else sueltas.push([g, 0, "sale", g.position.toArray()]);
      if (!vivo) pinta();
    },
    pon(f, n) {
      for (let k = 0; k < n; k++) {
        const i = filas[f].cajas.length, g = crear(f, i);
        filas[f].cajas.push(g);
        if (!quieto) sueltas.push([g, -0.09 * k - 0.05 * f, "entra", lugar(f, i)]);
      }
      if (!vivo) pinta();
    },
  };
}
