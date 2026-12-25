// Mostrador en 3D. Se carga solo cuando la persona llega a esa sección.
// Para compilarlo: npx esbuild fuente/*.js --bundle --splitting --minify --format=esm --outdir=3d
import {
  AdditiveBlending, AgXToneMapping, AmbientLight, BufferGeometry, DirectionalLight, EquirectangularReflectionMapping, Float32BufferAttribute, Group, Mesh,
  MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Points, PointsMaterial, Raycaster, Scene, SpotLight, SRGBColorSpace,
  TextureLoader, Timer, Vector2, WebGLRenderer,
} from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

export async function iniciar(lienzo, { alTocar, alLampara, quieto, noche }) {
  const render = new WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: "low-power" });
  render.toneMapping = AgXToneMapping;
  render.toneMappingExposure = 1.7;
  render.outputColorSpace = SRGBColorSpace;
  render.shadowMap.enabled = true;
  render.shadowMap.type = PCFShadowMap;
  let calidad = Math.min(devicePixelRatio || 1, 2);

  const escena = new Scene();
  const camara = new PerspectiveCamera(30, 1, 0.1, 20);
  const [cielo, modelo, cuarto, calle] = await Promise.all([
    new HDRLoader().loadAsync("modelos/cielo.hdr"),
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("modelos/mostrador.glb"),
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("modelos/cuarto.glb"),
    new TextureLoader().loadAsync("img/afuera.webp"),
  ]);
  cielo.mapping = EquirectangularReflectionMapping;
  const pm = new PMREMGenerator(render);
  escena.environment = pm.fromEquirectangular(cielo).texture;
  escena.environmentIntensity = noche ? 0.2 : 0.55;
  escena.environmentRotation.y = 2.2;
  cielo.dispose();
  pm.dispose();

  // Sol de la mañana por la izquierda, igual que en las fotos. De noche entra luz de la calle y manda la lámpara.
  const sol = new DirectionalLight(noche ? "#9fb6dc" : "#ffe3bd", noche ? 0.55 : 2.3);
  sol.position.set(-1.6, 2.1, 1.5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -1.1, right: 1.1, top: 0.9, bottom: -0.9, near: 0.5, far: 6 });
  sol.shadow.radius = 5;
  sol.shadow.normalBias = 0.004;
  escena.add(sol, new AmbientLight("#fff1dd", noche ? 0.05 : 0.1));

  const mundo = new Group();
  mundo.add(modelo.scene);
  escena.add(mundo);
  modelo.scene.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });

  // La mesa se alarga hacia el frente para que nunca se vea el borde.
  const mesa = modelo.scene.getObjectByName("mesa"), LARGO = 2.4;
  mesa.scale.z *= LARGO;
  mesa.position.z += 0.62;
  for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap"]) if (mesa.material[k]) mesa.material[k].repeat.y *= LARGO;

  // El cuarto: pared, repisa, reloj con la hora de la Ciudad de México y una lámpara que se prende y se apaga.
  const parte = (n) => mundo.getObjectByName(n);
  mundo.add(cuarto.scene);
  cuarto.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.receiveShadow = true;
    o.castShadow = !/pared|zocalo|raya|lampara/.test(o.name) && !/lampara/.test(o.parent.name);
    if (/lass/.test(o.material.name) && !/lamp/.test(o.material.name)) { o.castShadow = false; Object.assign(o.material, { transparent: true, opacity: 0.1, roughness: 0.05, depthWrite: false }); }
  });
  parte("pared").material.color.set("#ffeccb").multiplyScalar(1.5);
  parte("zocalo").material.color.set("#4aa0a6");
  parte("raya").material.color.set("#f2b632");
  parte("esc").material.color.set("#20262c");
  const mueble = new Group();
  for (const n of ["reloj", "hora", "minuto", "segundo"]) mueble.add(parte(n));
  mundo.add(mueble);
  const pan = (n, x, z, g) => { const c = modelo.scene.getObjectByName(n).clone(); c.scale.multiplyScalar(1.05); c.position.set(x, 0.572 + Math.abs(x + 0.5) * 0.1, z); c.rotation.set(0.35, g, 0.1); mundo.add(c); };
  pan("rosa", -0.55, -0.6, 0); pan("vain", -0.45, -0.61, 1); pan("choc", -0.5, -0.555, 2);
  const horaMX = new Intl.DateTimeFormat("en-US", { timeZone: "America/Mexico_City", hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" });
  const manos = [parte("hora"), parte("minuto"), parte("segundo")];
  let ultimo = -1;
  const reloj12 = () => {
    const ya = Math.floor(Date.now() / 1000);
    if (ya === ultimo) return;
    ultimo = ya;
    const [h, m, g] = horaMX.format(ya * 1000).split(":").map(Number);
    manos[0].rotation.z = -((h % 12) + m / 60) * (Math.PI / 6);
    manos[1].rotation.z = -(m + g / 60) * (Math.PI / 30);
    manos[2].rotation.z = -g * (Math.PI / 30);
  };

  const lampara = parte("lampara"), foco = new SpotLight("#ffbf78", 1, 4, 1.02, 0.65, 1.6), bombilla = [];
  lampara.traverse((o) => { if (o.isMesh && /glass/.test(o.material.name)) { o.material.emissive.set("#ffb765"); bombilla.push(o.material); } });
  foco.position.set(0, -0.53, 0);
  foco.target.position.set(0, -2, 0);
  foco.castShadow = true;
  foco.shadow.mapSize.set(1024, 1024);
  foco.shadow.camera.near = 0.08;
  foco.shadow.radius = 4;
  foco.shadow.normalBias = 0.004;
  lampara.add(foco, foco.target);
  let prendida = true, brillo = 1, empujon = 0;

  // Reflejo de verdad en el espejo. Enfrente está la calle, que solo se ve reflejada.
  calle.colorSpace = SRGBColorSpace;
  const afuera = new Mesh(new PlaneGeometry(7.2, 4.3), new MeshBasicMaterial({ map: calle, color: noche ? "#5a6486" : "#d2d2d2" }));
  afuera.position.set(0, 0.2, 3.4);
  afuera.rotation.y = Math.PI;
  const vidrio = parte("vidrio"), espejo = new Reflector(vidrio.geometry, { textureWidth: 384, textureHeight: 512, color: 0xe4e6e4, clipBias: 0.001 });
  espejo.position.copy(vidrio.position);
  espejo.position.z += 0.004;
  espejo.quaternion.copy(vidrio.quaternion);
  espejo.scale.copy(vidrio.scale);
  modelo.scene.getObjectByName("ornate_mirror_01_").add(espejo);
  vidrio.removeFromParent();
  escena.add(afuera);

  // Polvo que flota en la luz
  const N = 70, lugar = new Float32Array(N * 3), fase = Array.from({ length: N }, () => Math.random() * 6.28);
  for (let i = 0; i < N; i++) { lugar[i * 3] = (Math.random() - 0.5) * 1.5; lugar[i * 3 + 1] = Math.random() * 0.62; lugar[i * 3 + 2] = Math.random() * 0.9 - 0.45; }
  const polvo = new Points(new BufferGeometry().setAttribute("position", new Float32BufferAttribute(lugar, 3)), new PointsMaterial({ color: "#ffe2b0", size: 0.0035, transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false }));
  polvo.layers.set(1);   // El espejo no lo refleja.
  camara.layers.enable(1);
  mundo.add(polvo);

  // Cada giro es un grupo del modelo. Se guarda su lugar para que siempre regrese.
  const piezas = ["panaderia", "taller", "estetica", "papeleria"].map((n) => {
    const g = modelo.scene.getObjectByName(n);
    return { n, g, ancho: g.position.clone(), y: g.position.y, giro: g.rotation.y, alto: 0, rota: 0, desde: -9, elegido: 0 };
  });

  // En una pantalla angosta los objetos se acomodan en dos filas para verse grandes.
  const ANGOSTA = { panaderia: [-0.2, 0.33], taller: [0.27, 0.27], estetica: [-0.2, -0.22], papeleria: [0.06, -0.16] };
  const alPrincipio = parte("planta").position.x;
  let lejos = 2, alto = 0.6, mira = 0.2;
  const medir = () => {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    if (!w || !h) return;
    render.setPixelRatio(calidad);
    render.setSize(w, h, false);
    camara.aspect = w / h;
    const angosta = camara.aspect < 1.25;
    for (const p of piezas) {
      p.g.position.x = angosta ? ANGOSTA[p.n][0] : p.ancho.x;
      p.g.position.z = angosta ? ANGOSTA[p.n][1] : p.ancho.z;
    }
    const d = Math.max(1.75, (angosta ? 1.02 : 1.5) / (2 * Math.tan((camara.fov * Math.PI) / 360) * camara.aspect));
    mueble.position.x = angosta ? 0.0 : -0.36;
    lampara.position.x = angosta ? 0.34 : -0.02;
    lampara.position.y = angosta ? 1.25 : 1.21;
    lampara.position.z = -0.2;
    parte("planta").position.x = alPrincipio + (angosta ? -0.04 : 0.14);
    lejos = d;
    alto = 0.16 + d * (angosta ? 0.3 : 0.24);
    mira = angosta ? 0.2 : 0.25;
    camara.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(medir);
  ro.observe(lienzo);
  medir();

  const reloj = new Timer();
  let vivo = false, cuadros = 0, suma = 0, puntero = 0, angulo = 0, arrastre = 0, baja = 0;
  const pinta = () => {
    reloj.update();
    const t = reloj.getElapsed(), dt = Math.min(reloj.getDelta(), 0.05);
    for (const p of piezas) {
      const s = t - p.desde;
      const salto = s < 0.7 && !quieto ? Math.sin((s / 0.7) * Math.PI) * 0.13 : 0;
      const vuelta = s < 0.9 && !quieto ? (1 - Math.pow(1 - s / 0.9, 3)) * Math.PI * 2 : 0;
      p.g.position.y = p.y + salto;
      p.g.rotation.y = p.giro + vuelta;
    }
    // La cámara rodea la mesa: con el ratón un poco, arrastrando mucho más.
    const meta = Math.max(-0.62, Math.min(0.62, arrastre + puntero * 0.1 + (quieto ? 0 : Math.sin(t * 0.35) * 0.05)));
    angulo += (meta - angulo) * Math.min(1, dt * 5);
    camara.position.set(Math.sin(angulo) * lejos, alto, Math.cos(angulo) * lejos);
    camara.lookAt(0, mira, -0.05);
    empujon *= Math.exp(-dt * 0.7);
    if (!quieto) { lampara.rotation.z = Math.sin(t * 2.6) * (0.012 + empujon); lampara.rotation.x = Math.sin(t * 2.1 + 1) * (0.008 + empujon * 0.3); }
    brillo += ((prendida ? 1 : 0) - brillo) * Math.min(1, dt * 14);
    foco.intensity = brillo * (noche ? 3.4 : 2.2);
    for (const b of bombilla) b.emissiveIntensity = brillo * 5;
    polvo.material.opacity = 0.1 + brillo * 0.45;
    if (!quieto) {
      const a = polvo.geometry.attributes.position;
      for (let i = 0; i < N; i++) { a.array[i * 3] += Math.sin(t * 0.4 + fase[i]) * dt * 0.012; a.array[i * 3 + 1] += dt * 0.008; if (a.array[i * 3 + 1] > 0.62) a.array[i * 3 + 1] = 0.02; }
      a.needsUpdate = true;
    }
    reloj12();
    render.render(escena, camara);
    // Si el aparato va lento, baja la resolución y luego apaga las sombras.
    if (vivo && dt > 0) {
      suma += dt;
      if (++cuadros === 45) {
        const fps = 45 / suma;
        if (fps < 28 && calidad > 0.8) { calidad = Math.max(0.75, calidad * 0.72); medir(); }
        else if (fps < 24) {
          // Se apaga una cosa a la vez, de la menos notoria a la más notoria.
          baja++;
          if (baja === 1) foco.castShadow = false;
          if (baja === 2) espejo.onBeforeRender = () => {};
          if (baja === 3) sol.castShadow = false;
        }
        cuadros = suma = 0;
      }
    }
  };
  const seguir = (si) => { if (si !== vivo) { vivo = si; render.setAnimationLoop(si ? pinta : null); } };

  const rayo = new Raycaster(), v = new Vector2();
  const buscar = (e) => {
    const r = lienzo.getBoundingClientRect();
    v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayo.setFromCamera(v, camara);
    const h = rayo.intersectObjects(piezas.map((p) => p.g), true)[0];
    if (!h) return null;
    return piezas.find((p) => { let o = h.object; while (o) { if (o === p.g) return true; o = o.parent; } return false; });
  };
  const tocar = (n) => { const p = piezas.find((x) => x.n === n); if (p) p.desde = reloj.getElapsed(); if (!vivo) pinta(); };
  const tocaLampara = () => rayo.intersectObject(lampara, true).length > 0;
  const lampareo = () => { prendida = !prendida; empujon = 0.16; if (alLampara) alLampara(prendida); if (!vivo) pinta(); };
  let agarre = null, movio = false;
  lienzo.addEventListener("click", (e) => {
    if (movio) return;
    const p = buscar(e);
    if (tocaLampara()) lampareo(); else if (p) alTocar(p.n);
  });
  lienzo.addEventListener("pointerdown", (e) => { agarre = { x: e.clientX, a: arrastre }; movio = false; });
  addEventListener("pointerup", () => { agarre = null; });
  lienzo.addEventListener("pointercancel", () => { agarre = null; });
  lienzo.addEventListener("pointermove", (e) => {
    if (agarre) {
      const dx = e.clientX - agarre.x;
      if (Math.abs(dx) > 7) movio = true;
      if (movio) arrastre = Math.max(-0.6, Math.min(0.6, agarre.a - (dx / lienzo.clientWidth) * 1.7));
      return;
    }
    const r = lienzo.getBoundingClientRect();
    puntero = quieto ? 0 : ((e.clientX - r.left) / r.width - 0.5) * 2;
    if (e.pointerType === "mouse") lienzo.style.cursor = buscar(e) || tocaLampara() ? "pointer" : "grab";
  });
  lienzo.addEventListener("pointerleave", () => { puntero = 0; });
  render.compile(escena, camara);
  pinta();
  return { tocar, seguir, lampara: lampareo, cerrar() { seguir(false); ro.disconnect(); render.dispose(); } };
}
