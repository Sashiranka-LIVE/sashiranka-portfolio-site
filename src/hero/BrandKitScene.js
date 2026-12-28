// BrandKitScene: a physical brand-identity kit on the studio table, in three.js.
// Real geometry (thickness, bevels, extruded symbol), PBR materials with generated grain/linen normal maps,
// a room environment for reflections and a sun-like key light with soft shadows on a shadow-catcher table.
// Loaded only through canRun3D() → import(); never on the critical path.
import {
  ACESFilmicToneMapping, Box3, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry,
  Group, HemisphereLight, MathUtils, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster, RepeatWrapping, Scene, Shape, ShadowMaterial,
  SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const PAPER = '#EFE8DC', CREAM = '#E7DDCB', LINEN = '#D9CFBF', INK = '#1A1815';
const SERIF = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter Variable", Inter, sans-serif';
const SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter Variable", Inter, sans-serif';
const MONO = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter Variable", Inter, sans-serif';
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const damp = (a, b, k, dt) => MathUtils.lerp(a, b, 1 - Math.exp(-k * dt));

// ---------- procedural textures ----------
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c, srgb = true) => { const t = new CanvasTexture(c); if (srgb) t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t; };

// height field (grey canvas) → tangent-space normal map
function heightToNormal(src, strength = 2) {
  const { width: w, height: h } = src;
  const d = src.getContext('2d').getImageData(0, 0, w, h).data;
  const out = canvas(w, h); const ctx = out.getContext('2d'); const img = ctx.createImageData(w, h);
  const H = (x, y) => d[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x - 1, y) - H(x + 1, y)) * strength, dy = (H(x, y - 1) - H(x, y + 1)) * strength;
    const len = Math.hypot(dx, dy, 1); const i = (y * w + x) * 4;
    img.data[i] = ((dx / len) * 0.5 + 0.5) * 255; img.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
    img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); return out;
}

function grainHeight(size = 256, seed = 7) {
  const c = canvas(size, size); const ctx = c.getContext('2d'); const img = ctx.createImageData(size, size);
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < size * size; i++) { const v = 118 + rnd() * 20; img.data.set([v, v, v, 255], i * 4); }
  ctx.putImageData(img, 0, 0); return c;
}

function linenHeight(size = 256) {
  const c = canvas(size, size); const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < size; i += 3) {
    ctx.fillStyle = `rgba(255,255,255,${0.10 + Math.random() * 0.12})`; ctx.fillRect(0, i, size, 1.4);
    ctx.fillStyle = `rgba(0,0,0,${0.10 + Math.random() * 0.12})`; ctx.fillRect(i, 0, 1.4, size);
  }
  return c;
}

function repeatTex(t, r) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(r, r); return t; }

// ---------- painted faces (redrawn when the accent changes) ----------
const painters = {
  // letterpress business card face: debossed mark + name
  card(ctx, W, H, accent) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(W * 0.14, H * 0.24, H * 0.085, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK; ctx.font = `800 ${H * 0.13}px ${SERIF}`; ctx.fillText('Your Brand', W * 0.08, H * 0.7);
    ctx.font = `500 ${H * 0.055}px ${MONO}`; ctx.fillStyle = '#5b554c';
    ctx.fillText('STUDIO · COLOMBO', W * 0.08, H * 0.86);
  },
  cardBack(ctx, W, H, accent) { ctx.fillStyle = accent; ctx.fillRect(0, 0, W, H); },
  // phone screen: a matching website
  screen(ctx, W, H, accent) {
    ctx.fillStyle = '#0F0E0C'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#F5EFE5'; ctx.font = `800 ${W * 0.045}px ${SANS}`; ctx.fillText('Your Brand', W * 0.08, H * 0.075);
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(W * 0.88, H * 0.066, W * 0.025, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F5EFE5'; ctx.font = `800 ${W * 0.12}px ${SERIF}`;
    ctx.fillText('Made to', W * 0.08, H * 0.22); ctx.fillText('be known', W * 0.08, H * 0.3);
    ctx.fillStyle = accent; ctx.fillRect(W * 0.08, H * 0.34, W * 0.34, H * 0.045);
    ctx.fillStyle = '#0F0E0C'; ctx.font = `700 ${W * 0.035}px ${SANS}`; ctx.fillText('Get in touch', W * 0.11, H * 0.37);
    const g = ctx.createLinearGradient(0, H * 0.45, 0, H * 0.78);
    g.addColorStop(0, accent); g.addColorStop(1, '#2a1f18');
    ctx.fillStyle = g; ctx.fillRect(W * 0.08, H * 0.45, W * 0.84, H * 0.3);
    ctx.fillStyle = 'rgba(245,239,229,.35)';
    for (let i = 0; i < 3; i++) ctx.fillRect(W * 0.08, H * (0.81 + i * 0.045), W * (i === 2 ? 0.5 : 0.84), H * 0.018);
  },
  // letterhead: accent rule, mark, text lines
  letter(ctx, W, H, accent) {
    ctx.fillStyle = '#F3EEE5'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = accent; ctx.fillRect(W * 0.08, H * 0.07, W * 0.06, W * 0.06);
    ctx.fillStyle = INK; ctx.font = `800 ${W * 0.042}px ${SERIF}`; ctx.fillText('Your Brand', W * 0.17, H * 0.11);
    ctx.fillStyle = accent; ctx.fillRect(W * 0.08, H * 0.15, W * 0.84, 3);
    ctx.fillStyle = 'rgba(26,24,21,.16)';
    for (let i = 0; i < 12; i++) ctx.fillRect(W * 0.08, H * (0.22 + i * 0.045), W * (i % 4 === 3 ? 0.55 : 0.84), 5);
  },
  // envelope: flap fold lines, address block, accent seal is a separate mesh
  envelope(ctx, W, H, accent) {
    ctx.fillStyle = CREAM; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(80,64,44,.25)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W / 2, H * 0.55); ctx.lineTo(W, 0); ctx.stroke();
    ctx.fillStyle = accent; ctx.fillRect(W * 0.06, H * 0.78, W * 0.12, 4);
    ctx.fillStyle = 'rgba(26,24,21,.35)'; ctx.font = `500 ${H * 0.05}px ${MONO}`; ctx.fillText('YOUR BRAND · COLOMBO', W * 0.06, H * 0.88);
  },
  // linen book cover: debossed title (the symbol is real geometry)
  cover(ctx, W, H) {
    ctx.fillStyle = LINEN; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(60,48,36,.55)'; ctx.font = `500 ${W * 0.045}px ${MONO}`;
    ctx.letterSpacing = `${W * 0.008}px`;
    ctx.fillText('BRAND GUIDELINES', W * 0.1, H * 0.9);
    ctx.fillText('VOL. 01', W * 0.1, H * 0.94);
  },
};

function painted(key, w, h, accent) {
  const c = canvas(w, h); const t = tex(c);
  const paint = (hex) => { painters[key](c.getContext('2d'), w, h, hex); t.needsUpdate = true; };
  paint(accent);
  return { tex: t, paint };
}

// the embossed symbol: an open ring and a dot (a neutral stand-in brand mark)
function symbolShape(r = 0.34) {
  const a0 = Math.PI * 0.18, a1 = Math.PI * 1.82, ri = r * 0.64;
  const ring = new Shape();
  ring.absarc(0, 0, r, a0, a1, false);
  ring.absarc(0, 0, ri, a1, a0, true);
  const dot = new Shape(); dot.absarc(r * 0.82, 0, r * 0.16, 0, Math.PI * 2, false);
  return [ring, dot];
}

/**
 * @param {HTMLElement} root  the .kit figure; the canvas goes into its [data-kit-canvas]
 * @param {{ accent?: string, hero?: HTMLElement, mobile?: boolean, capture?: boolean, onReady?: () => void }} opts  capture keeps the drawing buffer (tools/still.html)
 * @returns {{ setAccent(hex: string): void, setScroll(p: number): void, intro(delay?: number): void, destroy(): void }}
 */
export function mountBrandKit(root, { accent = '#E83C24', hero = root, mobile = false, capture = false, onReady } = {}) {
  const host = root.querySelector('[data-kit-canvas]');
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: capture });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  host.append(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;

  const camera = new PerspectiveCamera(26, 1, 0.1, 60);
  const camBase = new Vector3(0.3, 2.7, 8.9), look = new Vector3(0.15, 1.05, 0.2);

  // warm afternoon sun from the window (upper left, behind), plus a cool low fill
  const sun = new DirectionalLight(0xffd6a3, 3.1);
  sun.position.set(-5.5, 7.5, 2.5); sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, new HemisphereLight(0xfff1e0, 0x241c16, 0.35));

  // shadow catcher: the footage's table shows through, only shadows are drawn
  const table = new Mesh(new PlaneGeometry(16, 16), new ShadowMaterial({ opacity: 0.5, color: 0x120a04 }));
  table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);

  const grainN = repeatTex(tex(heightToNormal(grainHeight(), 1.2), false), 3);
  const linenN = repeatTex(tex(heightToNormal(linenHeight(), 3), false), 2);
  const paperMat = (map, extra = {}) => new MeshStandardMaterial({ map, color: 0xffffff, roughness: 0.86, normalMap: grainN, ...extra });

  const kit = new Group(); scene.add(kit);
  const accentMats = []; // materials whose colour follows the accent
  const repaint = [];    // painted textures that follow the accent
  const items = [];      // interactive objects { obj, kind, base: {pos, rot}, lift }
  const shadowed = (m) => { m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return m; };
  const add = (obj, kind, depth) => {
    shadowed(obj); kit.add(obj);
    items.push({ obj, kind, depth, base: { p: obj.position.clone(), r: obj.rotation.clone() }, hover: 0 });
    return obj;
  };

  // --- 1. standing linen brand-guidelines book with an embossed vermilion symbol ---
  const book = new Group();
  const coverT = painted('cover', 512, 700, accent);
  const linen = new MeshStandardMaterial({ map: coverT.tex, normalMap: linenN, normalScale: new Vector2(0.9, 0.9), roughness: 0.95 });
  const pagesC = canvas(64, 512); { const x = pagesC.getContext('2d'); x.fillStyle = '#efe7da'; x.fillRect(0, 0, 64, 512); x.fillStyle = 'rgba(120,100,80,.18)'; for (let i = 0; i < 64; i += 2) x.fillRect(i, 0, 1, 512); }
  const pages = new MeshStandardMaterial({ map: tex(pagesC), roughness: 0.9 });
  const spine = new MeshStandardMaterial({ color: new Color('#B9AE9C'), normalMap: linenN, roughness: 0.95 });
  const bookMesh = new Mesh(new RoundedBoxGeometry(1.95, 2.7, 0.3, 2, 0.025), [pages, spine, pages, pages, linen, linen]);
  book.add(bookMesh);
  const symbolMat = new MeshPhysicalMaterial({ color: new Color(accent), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.5 });
  accentMats.push(symbolMat);
  const symbol = new Mesh(new ExtrudeGeometry(symbolShape(), { depth: 0.018, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 3, curveSegments: 40 }), symbolMat);
  symbol.position.set(0, 0.3, 0.152); book.add(symbol);
  book.position.set(-1.05, 1.36, -0.75); book.rotation.set(-0.07, 0.38, 0);
  add(book, 'book', 0.6);

  // --- 2. letterhead and envelope, flat on the table ---
  const letterT = painted('letter', 512, 724, accent); repaint.push(letterT, coverT);
  const letter = new Mesh(new BoxGeometry(1.5, 0.006, 2.12), [paperMat(null, { color: '#f3eee5' }), paperMat(null), paperMat(letterT.tex), paperMat(null), paperMat(null), paperMat(null)]);
  letter.position.set(0.55, 0.004, 0.15); letter.rotation.y = -0.22;
  add(letter, 'paper', 0.2);
  const envT = painted('envelope', 640, 360, accent); repaint.push(envT);
  const envelope = new Mesh(new BoxGeometry(2.05, 0.03, 1.16), [paperMat(null, { color: CREAM }), paperMat(null, { color: CREAM }), paperMat(envT.tex), paperMat(null, { color: CREAM }), paperMat(null, { color: CREAM }), paperMat(null, { color: CREAM })]);
  envelope.position.set(-0.55, 0.03, 1.05); envelope.rotation.y = 0.16;
  add(envelope, 'paper', 0.3);
  const seal = new Mesh(new CylinderGeometry(0.11, 0.115, 0.03, 40), new MeshPhysicalMaterial({ color: new Color(accent), roughness: 0.35, clearcoat: 0.6 }));
  accentMats.push(seal.material);
  seal.position.set(0, 0.03, 0.05); envelope.add(seal);

  // --- 3. a stack of business cards with coloured paper edges ---
  const cardFace = painted('card', 560, 320, accent); const cardBack = painted('cardBack', 8, 8, accent); repaint.push(cardFace, cardBack);
  const edgeMat = new MeshStandardMaterial({ color: new Color(accent), roughness: 0.8, normalMap: grainN });
  accentMats.push(edgeMat);
  const paperEdge = new MeshStandardMaterial({ color: new Color(PAPER), roughness: 0.85, normalMap: grainN });
  const stack = new Group(); const cardGeo = new BoxGeometry(1.05, 0.032, 0.6);
  for (let i = 0; i < 9; i++) {
    const edge = i % 3 === 1 ? edgeMat : paperEdge;
    const top = i === 8 ? paperMat(cardFace.tex) : paperMat(null, { color: PAPER });
    const c = new Mesh(cardGeo, [edge, edge, top, paperMat(cardBack.tex), edge, edge]);
    c.position.y = 0.016 + i * 0.033; c.rotation.y = Math.sin(i * 2.1) * 0.035; stack.add(c);
  }
  stack.position.set(0.35, 0.03, 1.35); stack.rotation.y = -0.35;
  add(stack, 'cards', 1.0);

  // --- 4. two thick letterpress cards, one leaning on the stack ---
  const thick = (rotY) => new Mesh(new RoundedBoxGeometry(1.05, 0.05, 0.6, 2, 0.008), [edgeMat, edgeMat, paperMat(cardFace.tex), paperMat(cardBack.tex), edgeMat, edgeMat]);
  const loose = thick(); loose.position.set(-1.12, 0.03, 1.72); loose.rotation.set(0, 0.5, 0);
  add(loose, 'cards', 1.2);
  const second = thick(); second.position.set(-1.0, 0.085, 1.64); second.rotation.set(0, 0.22, 0);
  add(second, 'cards', 1.2);

  // --- 5. metallic phone showing the matching website ---
  const phone = new Group();
  const body = new Mesh(new RoundedBoxGeometry(0.98, 2.0, 0.085, 4, 0.12), new MeshPhysicalMaterial({ color: new Color('#9a948c'), metalness: 1, roughness: 0.26, clearcoat: 0.4 }));
  phone.add(body);
  const screenT = painted('screen', 460, 940, accent); repaint.push(screenT);
  const glass = new MeshPhysicalMaterial({ map: screenT.tex, emissiveMap: screenT.tex, emissive: new Color('#ffffff'), emissiveIntensity: 0.55, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03 });
  const screen = new Mesh(new PlaneGeometry(0.9, 1.92), glass); screen.position.z = 0.0435; phone.add(screen);
  // a charcoal stand behind the phone, so it rests on something real
  const standMat = new MeshStandardMaterial({ color: new Color('#2a2622'), roughness: 0.55, metalness: 0.3 });
  const stand = new Mesh(new RoundedBoxGeometry(0.7, 0.9, 0.08, 2, 0.02), standMat);
  stand.position.set(0, -0.62, -0.28); stand.rotation.x = 0.42; phone.add(stand);
  const lip = new Mesh(new RoundedBoxGeometry(0.72, 0.06, 0.16, 2, 0.02), standMat);
  lip.position.set(0, -0.99, 0.03); phone.add(lip);
  phone.position.set(1.3, 1.06, -0.15); phone.rotation.set(-0.16, -0.42, 0);
  add(phone, 'phone', 0.9);

  // frame the composition
  const box = new Box3().setFromObject(kit); const centre = box.getCenter(new Vector3());
  look.x = centre.x; look.y = centre.y * 0.85;

  // ---------- interaction ----------
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: false };
  const drag = { on: false, x0: 0, yaw: 0, target: 0 };
  const ray = new Raycaster(); const ndc = new Vector2(); let hovered = null;
  const toLocal = (e) => {
    const r = host.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -(((e.clientY - r.top) / r.height) * 2 - 1), r };
  };
  const onMove = (e) => {
    const h = hero.getBoundingClientRect();
    pointer.tx = ((e.clientX - h.left) / h.width) * 2 - 1; pointer.ty = ((e.clientY - h.top) / h.height) * 2 - 1;
    const l = toLocal(e); ndc.set(l.x, l.y); pointer.inside = Math.abs(l.x) <= 1 && Math.abs(l.y) <= 1;
    if (drag.on) { drag.target = MathUtils.clamp(drag.yaw + (e.clientX - drag.x0) * 0.004, -0.32, 0.32); }
  };
  const onLeave = () => { pointer.tx = 0; pointer.ty = 0; pointer.inside = false; hovered = null; };
  const onDown = (e) => { drag.on = true; drag.x0 = e.clientX; drag.yaw = drag.target; host.setPointerCapture?.(e.pointerId); host.classList.add('is-dragging'); };
  const onUp = () => { if (!drag.on) return; drag.on = false; drag.target = 0; host.classList.remove('is-dragging'); };
  hero.addEventListener('pointermove', onMove, { passive: true });
  hero.addEventListener('pointerleave', onLeave);
  host.addEventListener('pointerdown', onDown);
  addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);

  // ---------- accent transitions (≈600 ms, per material, no global filter) ----------
  let accentFrom = new Color(accent), accentTo = new Color(accent), accentT = 1, painted600 = accent;
  const tmp = new Color();
  const setAccent = (hex) => {
    accentFrom = tmp.copy(accentMats[0].color).clone(); accentTo = new Color(hex); accentT = 0; painted600 = hex;
  };
  const stepAccent = (dt) => {
    if (accentT >= 1) return;
    accentT = Math.min(1, accentT + dt / 0.6);
    const c = tmp.copy(accentFrom).lerp(accentTo, ease(accentT));
    accentMats.forEach((m) => m.color.copy(c));
    const css = `#${c.getHexString(SRGBColorSpace)}`;
    repaint.forEach((p) => p.paint(accentT >= 1 ? painted600 : css));
  };

  // ---------- entrance + scroll ----------
  let introT = 1, introDelay = 0, scrollP = 0;
  const intro = (delay = 0.5) => { introT = 0; introDelay = delay; };

  // ---------- render loop ----------
  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1.2 ? 30 : 26;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  const cam = { yaw: 0, pitch: 0 }; let last = performance.now(), clock = 0, first = true;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
    pointer.x = damp(pointer.x, pointer.tx, 4, dt); pointer.y = damp(pointer.y, pointer.ty, 4, dt);

    // camera parallax, max ≈4°, plus constrained drag yaw that springs back
    drag.yaw = damp(drag.yaw, drag.on ? drag.target : 0, drag.on ? 10 : 3.2, dt);
    if (!drag.on) drag.target = drag.yaw;
    cam.yaw = MathUtils.degToRad(4) * pointer.x + drag.yaw; cam.pitch = MathUtils.degToRad(2.5) * pointer.y;
    const dist = MathUtils.lerp(camBase.length(), camBase.length() * 0.82, scrollP);
    const dir = camBase.clone().normalize().applyAxisAngle(new Vector3(0, 1, 0), -cam.yaw);
    dir.y += cam.pitch * 0.6;
    camera.position.copy(dir.normalize().multiplyScalar(dist)).add(new Vector3(0, 0, 0));
    camera.lookAt(look.x, look.y + scrollP * 0.25, look.z);

    // hover picking (one ray per frame, only when the pointer is over the canvas)
    if (pointer.inside && !drag.on) {
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(items.map((i) => i.obj), true)[0];
      hovered = hit ? items.find((i) => { let o = hit.object; while (o) { if (o === i.obj) return true; o = o.parent; } return false; }) : null;
    } else if (!pointer.inside) hovered = null;
    host.style.cursor = drag.on ? 'grabbing' : hovered ? 'grab' : '';

    // entrance: objects settle into place
    if (introT < 1) { introDelay -= dt; if (introDelay <= 0) introT = Math.min(1, introT + dt / 1.0); }
    const settle = 1 - ease(Math.max(0, introT));

    for (const it of items) {
      const sameKind = hovered && hovered.kind === it.kind;
      it.hover = damp(it.hover, sameKind ? 1 : 0, 6, dt);
      const { p, r } = it.base; const o = it.obj; const h = it.hover;
      const depthX = pointer.x * it.depth * 0.05, depthY = -pointer.y * it.depth * 0.03;
      o.position.set(p.x + depthX, p.y + depthY * 0.4 + settle * (0.35 + it.depth * 0.25), p.z + scrollP * it.depth * 0.15);
      o.rotation.set(r.x, r.y + settle * 0.25 * (it.depth - 0.6), r.z);
      if (it.kind === 'cards') { o.position.y += h * 0.12; o.rotation.x = r.x - h * 0.06; }
      if (it.kind === 'phone') { o.rotation.y = r.y + h * 0.22 + pointer.x * 0.05; o.rotation.x = r.x + h * 0.05; }
      if (it.kind === 'book') { o.rotation.y = r.y + pointer.x * 0.06 + h * 0.06; o.rotation.x = r.x - pointer.y * 0.03; }
    }
    host.style.opacity = String(1 - settle);
    stepAccent(dt);
    renderer.render(scene, camera);
    if (first) { first = false; onReady?.(); }
  };

  // pause rendering when the hero is off screen or the tab is hidden
  let onScreen = true;
  const sync = () => { last = performance.now(); renderer.setAnimationLoop(onScreen && !document.hidden ? frame : null); };
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }); io.observe(root);
  document.addEventListener('visibilitychange', sync);
  // canvas text needs the web fonts
  (document.fonts?.ready || Promise.resolve()).then(() => repaint.forEach((p) => p.paint(painted600)));
  sync();

  return {
    setAccent,
    setScroll(p) { scrollP = MathUtils.clamp(p, 0, 1); },
    intro,
    destroy() {
      renderer.setAnimationLoop(null); io.disconnect(); ro.disconnect();
      hero.removeEventListener('pointermove', onMove); hero.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
      document.removeEventListener('visibilitychange', sync);
      pmrem.dispose(); renderer.dispose(); renderer.domElement.remove();
    },
  };
}
