// Clientes en 3D del minijuego. Las reglas están en juego.js; aquí solo se dibuja.
import {
  AgXToneMapping, AmbientLight, AnimationClip, AnimationMixer, BoxGeometry, DirectionalLight, DoubleSide, EquirectangularReflectionMapping, Group,
  LoopRepeat, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene, Sphere, SRGBColorSpace, Timer, Vector3, WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

const QUIENES = ["ana", "luis", "don", "dona"];
const ROPA = ["#c2456b", "#2f7fa8", "#e8e2d2", "#d08a1c", "#3a7f55", "#6a55a0", "#b03a2c"];

export async function iniciar(lienzo) {
  const render = new WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: "low-power" });
  render.toneMapping = AgXToneMapping;
  render.toneMappingExposure = 1.5;
  render.outputColorSpace = SRGBColorSpace;
  render.shadowMap.enabled = true;
  render.shadowMap.type = PCFShadowMap;
  let calidad = Math.min(devicePixelRatio || 1, 1.75);
  const escena = new Scene(), camara = new PerspectiveCamera(42, 1, 0.1, 30);
  const cargar = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [cielo, gente, mostrador] = await Promise.all([
    new HDRLoader().loadAsync("modelos/cielo.hdr"), cargar.loadAsync("modelos/gente.glb"), cargar.loadAsync("modelos/mostrador.glb"),
  ]);
  cielo.mapping = EquirectangularReflectionMapping;
  const pm = new PMREMGenerator(render);
  escena.environment = pm.fromEquirectangular(cielo).texture;
  escena.environmentIntensity = 0.6;
  cielo.dispose();
  pm.dispose();

  // Sol de la calle por detrás y luz cálida del local por delante.
  const sol = new DirectionalLight("#ffe9c9", 2.1);
  sol.position.set(-2.4, 3.6, -2.2);
  const local = new DirectionalLight("#ffd9a8", 1.9);
  local.position.set(0.9, 3, 3.2);
  local.castShadow = true;
  local.shadow.mapSize.set(1024, 1024);
  Object.assign(local.shadow.camera, { left: -2, right: 2, top: 2, bottom: -1.5, near: 0.5, far: 8 });
  local.shadow.normalBias = 0.02;
  escena.add(sol, local, new AmbientLight("#fff0dc", 0.35));

  // El mostrador de madera con la tabla de pan
  const mesa = mostrador.scene.getObjectByName("mesa"), pan = mostrador.scene.getObjectByName("panaderia"), barra = new Group();
  mesa.receiveShadow = true;
  mesa.scale.x *= 1.6;
  mesa.scale.z *= 0.72;
  const pan2 = pan.clone();
  pan.position.set(-0.52, 0, 0.02);
  pan2.position.set(0.56, 0, 0.04);
  pan2.rotation.y = 2.8;
  barra.add(mesa, pan, pan2);
  barra.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  // Frente del mueble, para que no se vean los pies por debajo de la madera
  const frente = new Mesh(new BoxGeometry(9, 1.4, 0.04), mesa.material.clone());
  for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap"]) if (frente.material[k]) { frente.material[k] = frente.material[k].clone(); frente.material[k].repeat.set(6, 1); frente.material[k].rotation = Math.PI / 2; }
  frente.material.color.set("#c9b48f");
  frente.position.set(0, -0.75, 0.37);
  barra.add(frente);
  barra.position.set(0, 0.96, 0.36);
  escena.add(barra);

  // Todos usan los mismos movimientos, ajustados a la altura de su cadera.
  const H = gente.scene.userData.cadera, moldes = {};
  gente.scene.updateMatrixWorld(true);
  for (const q of QUIENES) {
    const raiz = gente.scene.getObjectByName(q), cadera = raiz.getObjectByName(q + "_Hips").position.clone(), clips = {};
    raiz.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      o.boundingSphere = new Sphere(new Vector3(0, 0.9, 0), 1.6);
      if (/pelo/.test(o.name)) { o.material.alphaTest = 0.42; o.material.transparent = false; }
      if (/pelo|extra|ropa/.test(o.name)) o.material.side = DoubleSide;
      // El delantal se separa un poco de la ropa para que no la atraviese al moverse.
      if (/dona_extra/.test(o.name)) o.material.onBeforeCompile = (m) => { m.vertexShader = m.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normalize(objectNormal) * SEPARA;".replace("SEPARA", (0.03 / o.scale.x).toFixed(5))); };
    });
    for (const a of gente.animations) {
      const pistas = a.tracks.map((t) => {
        const n = t.clone();
        n.name = t.name.replace(/^ana_/, q + "_");
        if (/position$/.test(n.name)) {
          n.values = Float32Array.from(n.values);
          for (let i = 0; i < n.values.length; i += 3) for (let e = 0; e < 3; e++) n.values[i + e] = cadera.getComponent(e) + (n.values[i + e] - H[e]) * (cadera.y / H[1]);
        }
        return n;
      });
      clips[a.name] = new AnimationClip(a.name, a.duration, pistas);
    }
    moldes[q] = { raiz, clips };
  }

  const LUGARES = [-0.78, 0, 0.78], FONDO = -0.36, vivos = new Set(), puestos = [null, null, null];
  const poner = (p, nombre, ritmo = 1) => {
    if (p.nombre === nombre) return;
    const a = p.mix.clipAction(p.clips[nombre]);
    a.reset().setLoop(LoopRepeat).play();
    a.timeScale = ritmo;
    if (p.accion) a.crossFadeFrom(p.accion, 0.25, false);
    p.accion = a;
    p.nombre = nombre;
  };
  const llega = (i, quien) => {
    const m = moldes[quien], g = clone(m.raiz), lado = i === 1 ? (Math.random() < 0.5 ? -1 : 1) : i - 1;
    const tela = ROPA[Math.floor(Math.random() * ROPA.length)];
    g.traverse((o) => { if (o.isMesh && /_ropa/.test(o.name)) { o.material = o.material.clone(); o.material.color.set(tela); } });
    g.position.set(lado * 3.1, 0, FONDO - 0.9);
    const p = { g, mix: new AnimationMixer(g), clips: m.clips, meta: new Vector3(LUGARES[i], 0, FONDO), i, sale: false, giro: 0 };
    poner(p, "caminar", 1.5);
    escena.add(g);
    vivos.add(p);
    puestos[i] = p;
  };
  const sale = (i, contento) => {
    const p = puestos[i];
    if (!p) return;
    puestos[i] = null;
    p.sale = true;
    p.espera = contento ? 0.9 : 0.15;
    if (contento) poner(p, "saluda", 1.4);
    p.meta = new Vector3((i === 0 ? -1 : 1) * 3.4, 0, FONDO - 1);
  };
  const gesto = (i, n) => { const p = puestos[i]; if (p && p.quieto) poner(p, n); };

  const v = new Vector3();
  const cabeza = (i) => { v.set(LUGARES[i], 1.86, FONDO).project(camara); return [(v.x * 0.5 + 0.5) * 100, (-v.y * 0.5 + 0.5) * 100]; };
  const medir = () => {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    if (!w || !h) return;
    render.setPixelRatio(calidad);
    render.setSize(w, h, false);
    camara.aspect = w / h;
    const d = Math.max(2.35, 1.17 / (Math.tan((camara.fov * Math.PI) / 360) * camara.aspect));
    camara.position.set(0, 1.62, FONDO + d);
    camara.lookAt(0, 1.24, FONDO);
    camara.updateProjectionMatrix();
    camara.updateMatrixWorld();
  };
  const ro = new ResizeObserver(medir);
  ro.observe(lienzo);
  medir();

  const reloj = new Timer(), rumbo = new Vector3();
  let vivo = false, n = 0, suma = 0;
  const pinta = () => {
    reloj.update();
    const dt = Math.min(reloj.getDelta(), 0.05);
    for (const p of vivos) {
      p.mix.update(dt);
      if (p.espera > 0) { p.espera -= dt; if (p.espera <= 0) poner(p, "caminar", 1.7); continue; }
      rumbo.copy(p.meta).sub(p.g.position);
      const falta = rumbo.length(), paso = dt * (p.sale ? 2.3 : 2.05);
      if (falta > paso) {
        p.g.position.addScaledVector(rumbo.normalize(), paso);
        p.giro = Math.atan2(rumbo.x, rumbo.z);
      } else if (p.sale) {
        escena.remove(p.g);
        p.mix.stopAllAction();
        vivos.delete(p);
        continue;
      } else {
        p.g.position.copy(p.meta);
        p.giro = 0;
        if (!p.quieto) { p.quieto = true; poner(p, "platica"); }
      }
      const d = Math.atan2(Math.sin(p.giro - p.g.rotation.y), Math.cos(p.giro - p.g.rotation.y));
      p.g.rotation.y += d * Math.min(1, dt * 9);
    }
    render.render(escena, camara);
    if (dt > 0) {
      suma += dt;
      if (++n === 50) {
        const fps = n / suma;
        if (fps < 27 && calidad > 0.75) { calidad = Math.max(0.7, calidad * 0.72); medir(); }
        else if (fps < 23 && local.castShadow) local.castShadow = false;
        n = suma = 0;
      }
    }
  };
  render.compile(escena, camara);
  pinta();
  return {
    llega, sale, gesto, cabeza,
    vaciar() { puestos.forEach((_, i) => sale(i, false)); },
    seguir(si) { if (si !== vivo) { vivo = si; render.setAnimationLoop(si ? pinta : null); } },
  };
}
