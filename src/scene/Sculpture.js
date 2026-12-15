// Live version of the red ribbed sculpture in the AI section (three.js).
// Loaded only through canRun3D() → import(), when the section comes near the screen.
import {
  ACESFilmicToneMapping, Color, Curve, DirectionalLight, InstancedMesh, MathUtils, Matrix4, MeshPhysicalMaterial,
  Object3D, PerspectiveCamera, PMREMGenerator, PointLight, Quaternion, Scene, SRGBColorSpace, TorusGeometry, Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { curvePoint, ribScale, ribTwist, RIBS } from './sculptureMath.js';

class Loop extends Curve {
  getPoint(t, target = new Vector3()) { const p = curvePoint(t); return target.set(p.x, p.y, p.z); }
}

export function mountSculpture(root, { mobile = false, onReady } = {}) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.5));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  root.append(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0.2, 8.2);

  // warm key from above-left, hot rim from behind-right, glow underneath (like the photo's reflection)
  const key = new DirectionalLight(0xffd2b8, 1.4); key.position.set(-3, 4, 5); scene.add(key);
  const rim = new DirectionalLight(0xff4a1a, 2.4); rim.position.set(4, 1, -4); scene.add(rim);
  const under = new PointLight(0xff2a00, 10, 8); under.position.set(0.4, -2.4, 1.2); scene.add(under);

  const n = mobile ? RIBS.mobile : RIBS.desktop;
  const curve = new Loop();
  const frames = curve.computeFrenetFrames(n, true);
  const rib = new TorusGeometry(1, 0.021, 6, 64);
  const mat = new MeshPhysicalMaterial({
    color: new Color('#b81500'), emissive: new Color('#2a0300'), roughness: 0.16, metalness: 0.08,
    clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.55,
  });
  const mesh = new InstancedMesh(rib, mat, n);
  const group = new Object3D();
  group.add(mesh);
  group.rotation.set(-0.35, 0.5, 0.1);
  group.scale.setScalar(0.9);
  scene.add(group);

  const m = new Matrix4(), basis = new Matrix4(), q = new Quaternion(), twist = new Quaternion();
  const pos = new Vector3(), scl = new Vector3(), Z = new Vector3(0, 0, 1);
  const place = (time) => {
    for (let i = 0; i < n; i++) {
      const u = i / n;
      curve.getPoint(u, pos);
      // ring faces along the loop: its local Z = tangent, X/Y = normal/binormal
      basis.makeBasis(frames.normals[i], frames.binormals[i], frames.tangents[i]);
      q.setFromRotationMatrix(basis).multiply(twist.setFromAxisAngle(Z, ribTwist(u)));
      const s = ribScale(u, time);
      scl.set(0.66 * s, 0.2 * s, 1); // a flattened oval → the ribbon in the photo
      mesh.setMatrixAt(i, m.compose(pos, q, scl));
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  place(0);

  // pointer: the sculpture leans toward the cursor, then eases back
  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  const onMove = (e) => {
    const r = root.getBoundingClientRect();
    target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
  };
  const section = root.closest('section') || root;
  section.addEventListener('pointermove', onMove);
  section.addEventListener('pointerleave', () => { target.x = 0; target.y = 0; });

  const resize = () => {
    const { width, height } = root.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = camera.aspect < 0.9 ? 9.6 : 8.2;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(root); resize();

  let t0 = performance.now(), time = 0, ready = false;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now; time += dt;
    cur.x = MathUtils.damp(cur.x, target.x, 3, dt);
    cur.y = MathUtils.damp(cur.y, target.y, 3, dt);
    group.rotation.y = 0.5 + time * 0.18 + cur.x * 0.35;
    group.rotation.x = -0.35 + Math.sin(time * 0.4) * 0.06 + cur.y * 0.22;
    group.position.y = Math.sin(time * 0.7) * 0.06;
    place(time);
    renderer.render(scene, camera);
    if (!ready) { ready = true; onReady?.(); }
  };

  // render only while the section is on screen and the tab is visible
  let onScreen = true;
  const sync = () => { t0 = performance.now(); renderer.setAnimationLoop(onScreen && !document.hidden ? frame : null); };
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }); io.observe(root);
  document.addEventListener('visibilitychange', sync);
  sync();

  return {
    destroy() {
      renderer.setAnimationLoop(null); io.disconnect(); ro.disconnect();
      document.removeEventListener('visibilitychange', sync);
      rib.dispose(); mat.dispose(); pmrem.dispose(); renderer.dispose(); renderer.domElement.remove();
    },
  };
}
