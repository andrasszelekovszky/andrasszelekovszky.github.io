// Kin in 3D. One WebGL renderer draws every Kin on screen into its own small canvas, so there is
// one GPU context however many Kins a page shows. The model (kin.glb) is sculpted and rigged in
// Blender; everything alive (breathing, the two independent eyes, blinks, the head turning to
// you, the tail, the colour change, moods) is driven here, every frame, by springs.
// Built with esbuild into js/kin3d.js. The SVG Kin stays underneath as the fallback.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, SphereGeometry, PlaneGeometry, MeshPhysicalMaterial,
  MeshBasicMaterial, CanvasTexture, HemisphereLight, DirectionalLight, Color, Vector3, Quaternion, Euler,
  PMREMGenerator, NeutralToneMapping, SRGBColorSpace, MathUtils, Vector2, Raycaster, Plane,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const META = __KIN_META__;
const BASE_YAW = MathUtils.degToRad(-145);   // at rest Kin looks to the left, a little towards you
const FACE_YAW = MathUtils.degToRad(55);     // turning this far brings his face to you
const BUF = 512;                              // the shared drawing buffer
const OVER = 1.3;                             // canvases overhang their box by 15% each side
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const UP = new Vector3(0, 1, 0), FWD = new Vector3(1, 0, 0), SIDE = new Vector3(0, 0, 1);
const v3 = a => new Vector3(a[0], a[1], a[2]);

let renderer, scene, camera, pivot, model, skin, lidMat, eyes = {}, bones = {}, rest = {}, shadow, ready = false;
const kins = new Set();

// ---------- springs ----------
function spring(o, k, target, dt, stiff = 120, damp = 16) {
  const vk = k + '_v';
  const v = (o[vk] || 0) + ((target - o[k]) * stiff - (o[vk] || 0) * damp) * dt;
  o[vk] = v; o[k] += v * dt;
}

// ---------- the skin shader: colour from paint masks, fine scales, the colour wave ----------
const SKIN_HEAD = `
uniform vec3 uKc; uniform float uHue; uniform float uSat; uniform float uScale; uniform float uGlow;
varying vec4 vMask; varying vec3 vRest;
vec3 hue3(vec3 c, float h) {
  const vec3 k = vec3(0.57735);
  float ca = cos(h);
  return c * ca + cross(k, c) * sin(h) + k * dot(k, c) * (1.0 - ca);
}
vec3 hash3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453);
}
// round, domed scales: height falls off from each scale's centre, with a soft groove between
float scales(vec3 p) {
  vec3 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(float(x), float(y), float(z)); vec3 r = g + 0.2 + hash3(i + g) * 0.6 - f; float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
  }
  float e = sqrt(d2) - sqrt(d1);
  return smoothstep(0.0, 0.35, e) * (1.0 - 0.5 * smoothstep(0.1, 0.7, sqrt(d1)));
}
`;
function skinMaterial() {
  const m = new MeshPhysicalMaterial({ roughness: 0.52, metalness: 0, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new Color('#ffffff'), clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.3 });
  m.userData.u = { uKc: { value: new Color('#2fcf6b') }, uHue: { value: 0 }, uSat: { value: 1 }, uScale: { value: 1 }, uGlow: { value: 0 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 color;\nvarying vec4 vMask; varying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMask = color; vRest = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + SKIN_HEAD)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `
        vec3 kc = hue3(uKc, uHue);
        float lum = dot(kc, vec3(0.2126, 0.7152, 0.0722));
        kc = mix(vec3(lum), kc, uSat);
        kc = mix(vec3(dot(kc, vec3(0.2126, 0.7152, 0.0722))), kc, 0.88);
        kc = pow(kc, vec3(1.22)) * 0.8;
        vec3 belly = mix(mix(kc, vec3(1.0), 0.62), vec3(1.0, 0.9, 0.62), 0.22);
        vec3 col = mix(kc, belly, vMask.r);
        col = mix(col, kc * 0.42, vMask.g);
        col = mix(col, vec3(0.95, 0.38, 0.5), vMask.a * 0.5);
        col = mix(col, vec3(0.05, 0.07, 0.09), vMask.b);
        float sc = scales(vRest * 40.0);
        float fw = length(fwidth(vRest * 40.0));
        float sk = uScale * (1.0 - smoothstep(0.18, 0.45, fw)) * (1.0 - vMask.b);
        col *= mix(1.0, 0.9 + 0.1 * sc, sk);
        vec4 diffuseColor = vec4(col, opacity);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float h = sc * sk;
          vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
          float hx = dFdx(h), hy = dFdy(h);
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
          float det = dot(dpx, r1);
          vec3 grad = sign(det) * (hx * r1 + hy * r2);
          normal = normalize(abs(det) * normal - grad * 0.004);
        }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow;');
  };
  return m;
}

// ---------- the eyes ----------
function eyeTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  const row = (a, b, col) => { x.fillStyle = col; x.fillRect(0, a / Math.PI * 128, 256, (b - a) / Math.PI * 128 + 1); };
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#f4f7fa'); g.addColorStop(1, '#c9d3dc');
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  const ir = x.createLinearGradient(0, 0.42 / Math.PI * 128, 0, 0.66 / Math.PI * 128);
  ir.addColorStop(0, '#5a3410'); ir.addColorStop(0.45, '#b9761f'); ir.addColorStop(0.85, '#d9a23c'); ir.addColorStop(1, '#4a2c10');
  x.fillStyle = ir; x.fillRect(0, 0.42 / Math.PI * 128, 256, 0.24 / Math.PI * 128);
  row(0, 0.43, '#0c0f12');
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function buildEye(side, head) {
  const C = v3(META.eyeC[side]), N = v3(META.eyeN[side]).normalize(), R = META.eyeR;
  const socket = new Group();
  socket.position.copy(C);
  socket.up.set(0, 1, 0);
  socket.lookAt(C.clone().add(N));
  model.add(socket); model.updateMatrixWorld(true);
  head.attach(socket);
  const ball = new Group(); socket.add(ball);
  const g = new SphereGeometry(R, 40, 24); g.rotateX(Math.PI / 2);
  const eyeM = new MeshPhysicalMaterial({ map: eyeTexture(), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.1 });
  ball.add(new Mesh(g, eyeM));
  const glint = new Mesh(new SphereGeometry(R * 0.16, 12, 8), new MeshBasicMaterial({ color: 0xffffff }));
  socket.add(glint);
  const glint2 = new Mesh(new SphereGeometry(R * 0.07, 10, 6), new MeshBasicMaterial({ color: 0xffffff }));
  socket.add(glint2);
  // eyelids: two caps of skin that roll over the eyeball
  const up = new Mesh(new SphereGeometry(R * 1.045, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
  const lo = new Mesh(new SphereGeometry(R * 1.04, 36, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidMat);
  socket.add(up, lo);
  return { socket, ball, glint, glint2, up, lo, side: +side };
}

// ---------- loading ----------
async function init() {
  const cv = document.createElement('canvas'); cv.width = BUF; cv.height = BUF;
  renderer = new WebGLRenderer({ canvas: cv, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1); renderer.setSize(BUF, BUF, false);
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 0.88;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  scene = new Scene();
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  scene.add(new HemisphereLight(0xeaf6ff, 0x55606a, 0.22));
  const key = new DirectionalLight(0xfff0dc, 2.5); key.position.set(-1.6, 2.6, 2.4); scene.add(key);
  const rim = new DirectionalLight(0xd6ecff, 2.2); rim.position.set(2.2, 1.6, -2.4); scene.add(rim);
  camera = new PerspectiveCamera(28, 1, 0.1, 20);
  camera.position.set(0, 0.8, 2.9); camera.lookAt(0, 0.55, 0);

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('../kin.glb?v=' + __GLB_V__, import.meta.url).href);
  model = gltf.scene;
  pivot = new Group(); scene.add(pivot); pivot.add(model);
  model.traverse(o => {
    if (o.isSkinnedMesh) { skin = o; o.frustumCulled = false; }
    if (o.isBone) bones[o.name] = o;
  });
  skin.material = skinMaterial();
  lidMat = new MeshPhysicalMaterial({ roughness: 0.5, sheen: 0.5, sheenColor: new Color('#ffffff'), envMapIntensity: 0.7 });
  model.updateMatrixWorld(true);
  const q = new Quaternion();
  for (const [n, b] of Object.entries(bones)) {
    b.getWorldQuaternion(q);
    rest[n] = { q: b.quaternion.clone(), p: b.position.clone(), inv: q.clone().invert() };
  }
  eyes = { l: buildEye('1', bones.head), r: buildEye('-1', bones.head) };
  // mouth point, carried by the head
  const mouth = new Group(); mouth.position.copy(v3(META.mouth)); model.add(mouth); model.updateMatrixWorld(true); bones.head.attach(mouth);
  eyes.mouth = mouth;
  // soft contact shadow
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const sx = sc.getContext('2d'); const rg = sx.createRadialGradient(64, 64, 4, 64, 64, 64);
  rg.addColorStop(0, 'rgba(10,30,40,.5)'); rg.addColorStop(1, 'rgba(10,30,40,0)'); sx.fillStyle = rg; sx.fillRect(0, 0, 128, 128);
  shadow = new Mesh(new PlaneGeometry(1.5, 0.75), new MeshBasicMaterial({ map: new CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; scene.add(shadow);
  pivot.rotation.y = BASE_YAW;
  ready = true;
}

// ---------- posing ----------
const tq = new Quaternion(), ta = new Vector3();
function resetPose() {
  for (const [n, b] of Object.entries(bones)) { b.quaternion.copy(rest[n].q); b.position.copy(rest[n].p); b.scale.set(1, 1, 1); }
}
function rot(name, axis, ang) {
  if (!ang) return;
  const b = bones[name]; if (!b) return;
  ta.copy(axis).applyQuaternion(rest[name].inv).normalize();
  b.quaternion.multiply(tq.setFromAxisAngle(ta, ang));
}
const now = () => performance.now();
const smooth = x => x * x * (3 - 2 * x);

// ---------- one Kin on the page ----------
const ptr = { x: 0, y: 0, at: -1e9 };
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = now(); }, { passive: true });
addEventListener('pointerdown', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = now(); }, { passive: true });

function stateOf(k) {
  if (k._k3) return k._k3;
  const t = now();
  k._k3 = {
    yaw: 0, pitch: 0, tilt: 0, lean: 0, hue: 0, sat: 1, sq: 0, lid: 0.25, hop: 0,
    eyes: { l: { y: 0, p: 0 }, r: { y: 0, p: 0 } }, tg: { l: [0, 0], r: [0, 0] }, gazeAt: 0,
    blinkAt: t + 1500 + Math.random() * 3000, blink: 0, phase: 'rest', next: t + 1500 + Math.random() * 3000,
    seed: Math.random() * 100, mood: '', moodAt: t, waveAt: -1e9, hopAt: -1e9, chromaAt: -1e9, gulpAt: -1e9,
  };
  return k._k3;
}
const moodOf = k => {
  const c = k.getAttribute('class') || '';
  for (const m of ['happy', 'sad', 'think', 'wave', 'fire', 'hear']) if (new RegExp(`\\b${m}\\b`).test(c)) return m;
  return 'idle';
};

// Where Kin wants his head and body right now.
function intent(k, st, t) {
  const m = moodOf(k);
  if (m !== st.mood) {
    if (m === 'happy') { st.hopAt = t; st.chromaAt = t; }
    if (m === 'wave') st.waveAt = t;
    st.mood = m; st.moodAt = t;
  }
  if (k.classList.contains('gulp') && t - st.gulpAt > 600) st.gulpAt = t;
  const out = { yaw: 0, pitch: 0, tilt: 0, lean: 0, lid: 0.18, sq: 0 };
  if (k._profile) return { ...out, pitch: 0.12, lean: 1, lid: 0.05 };
  if (k._face || m === 'happy' || m === 'fire') return { ...out, yaw: FACE_YAW, tilt: k._face ? -0.16 : 0, sq: m === 'happy' ? 0.55 : 0, lid: 0.1 };
  if (m === 'sad') return { ...out, yaw: FACE_YAW * 0.6, pitch: -0.32, lid: 0.55 };
  if (m === 'think') return { ...out, yaw: FACE_YAW * 0.25, pitch: 0.18, tilt: 0.2, lid: 0.3 };
  if (m === 'hear') return { ...out, yaw: FACE_YAW * 0.7, tilt: -0.22 + 0.08 * Math.sin(t / 700), lid: 0.12 };
  // idle life: rests looking ahead, now and then glances up, or turns to look at you and cocks his head
  if (t > st.next) {
    st.phase = st.phase !== 'rest' ? 'rest' : Math.random() < 0.6 ? 'look' : 'glance';
    st.start = t;
    st.next = t + (st.phase === 'rest' ? 3500 + Math.random() * 4500 : st.phase === 'look' ? 2400 + Math.random() * 1400 : 1200 + Math.random() * 700);
  }
  if (st.phase === 'look') return { ...out, yaw: FACE_YAW, tilt: t - st.start > 650 && st.next - t > 550 ? -0.15 : 0 };
  if (st.phase === 'glance') return { ...out, pitch: 0.16, yaw: 0.15 };
  return out;
}

// Where each eye looks. A chameleon's eyes move on their own; when you move, both find you.
const wp = new Vector3(), ndc = new Vector2(), ray = new Raycaster(), plane = new Plane(new Vector3(0, 0, 1), -0.9);
function screenToWorld(k, x, y, out) {
  const r = k._cv.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -(((y - r.top) / r.height) * 2 - 1));
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(plane, out) || out.set(0, 0.6, 2);
}
function gazeTargets(k, st, t) {
  const word = k._profile && document.querySelector('.catch .cword');
  if (word) {
    const r = word.getBoundingClientRect();
    return { both: screenToWorld(k, r.left + r.width / 2, r.top + r.height / 2, wp).clone() };
  }
  if (t - ptr.at < 2500) return { both: screenToWorld(k, ptr.x, ptr.y, wp).clone() };
  if (k._face || /happy|sad|fire/.test(st.mood) || st.phase === 'look') return { both: camera.position.clone() };
  if (t > st.gazeAt) {
    const rnd = () => Math.random() < 0.4 ? null : [Math.random() * 1.6 - 0.8, Math.random() * 1.0 - 0.45];
    const a = rnd(), b = Math.random() < 0.45 ? a : rnd();
    st.tg = { l: a, r: b };
    st.gazeAt = t + 900 + Math.random() * 1800;
  }
  return { l: st.tg.l, r: st.tg.r };
}
const ew = new Vector3(), ed = new Vector3(), iq = new Quaternion();
function aimEye(e, est, target, local, dt, calm) {
  let y = 0, p = 0;
  if (target) {
    e.socket.getWorldPosition(ew);
    ed.copy(target).sub(ew);
    e.socket.getWorldQuaternion(iq); ed.applyQuaternion(iq.invert());
    y = Math.atan2(ed.x, ed.z); p = Math.atan2(ed.y, Math.hypot(ed.x, ed.z));
  } else if (local) { y = local[0]; p = local[1]; }
  y = MathUtils.clamp(y, -0.95, 0.95); p = MathUtils.clamp(p, -0.6, 0.6);
  if (calm) { est.y = y; est.p = p; } else { spring(est, 'y', y, dt, 520, 40); spring(est, 'p', p, dt, 520, 40); }
  e.ball.rotation.set(-est.p, est.y, 0, 'YXZ');
}

const cssColor = new Color(), tmpC = new Color();
function pose(k, st, t, dt) {
  const calm = still();
  const want = intent(k, st, t);
  for (const key of ['yaw', 'pitch', 'tilt', 'lean']) {
    if (calm) st[key] = want[key]; else spring(st, key, want[key], dt, key === 'lean' ? 160 : 70, key === 'lean' ? 18 : 11);
  }
  if (calm) { st.sq = want.sq; st.lid = want.lid; } else { spring(st, 'sq', want.sq, dt, 140, 18); spring(st, 'lid', want.lid, dt, 140, 18); }
  resetPose();
  const s = st.seed, br = calm ? 0 : Math.sin(t / 620 + s);                     // breathing
  const excited = st.mood === 'fire' ? 1 : 0;
  // hop with squash when he gets happy
  const hp = (t - st.hopAt) / 520;
  const hop = hp > 0 && hp < 1 && !calm ? Math.sin(Math.PI * hp) : 0;
  const bounce = excited && !calm ? Math.abs(Math.sin(t / 260)) * 0.25 : 0;
  bones.root.position.y += (hop * 0.13 + bounce * 0.05) * 1;
  shadow.scale.setScalar(1 - (hop * 0.13 + bounce * 0.05) * 1.6);
  shadow.material.opacity = 1 - hop * 0.5;
  rot('hips', SIDE, 0.015 * br - hop * 0.08);
  rot('chest', SIDE, 0.02 * br + st.lean * 0.12);
  rot('hips', FWD, calm ? 0 : 0.02 * Math.sin(t / 1300 + s));
  // neck and head: turn, nod, cock
  rot('neck', UP, st.yaw * 0.38); rot('head', UP, st.yaw * 0.62);
  rot('neck', SIDE, st.pitch * 0.4 - 0.012 * br + st.lean * 0.18); rot('head', SIDE, st.pitch * 0.6 - st.lean * 0.06);
  rot('head', FWD, st.tilt);
  const gp = (t - st.gulpAt) / 450;
  if (gp > 0 && gp < 1) bones.neck.scale.setScalar(1 + 0.08 * Math.sin(Math.PI * gp));
  // tail: a slow curl and uncurl, tighter when happy
  for (let i = 0; i < 10; i++) {
    const a = calm ? 0 : Math.sin(t / 900 - i * 0.42 + s) * (0.025 + 0.004 * i) + (st.mood === 'happy' ? 0.03 : 0) - (st.mood === 'sad' ? 0.03 : 0);
    rot(`tail${i}`, SIDE, -a);
  }
  // wave hello with the front leg
  const wv = (t - st.waveAt) / 1500;
  if (wv > 0 && wv < 1 && !calm) {
    const env = smooth(Math.min(1, wv * 4)) * smooth(Math.min(1, (1 - wv) * 4));
    rot('FL_up', FWD, -1.25 * env); rot('FL_up', SIDE, 0.5 * env);
    rot('FL_low', SIDE, (0.6 + 0.45 * Math.sin(wv * Math.PI * 8)) * env);
  }
  // colour: his language colour, a rainbow wave when happy, grey and quiet when sad
  if (!st.kcAt || t - st.kcAt > 500) { st.kcAt = t; st.kcRead = getComputedStyle(k).getPropertyValue('--kc').trim() || '#2fcf6b'; }
  const cv = st.kcRead;
  if (cv !== st.kcCss) { st.kcCss = cv; try { st.kc = new Color(cv); } catch { st.kc = new Color('#2fcf6b'); } }
  const cp = (t - st.chromaAt) / 1800;
  const hue = cp > 0 && cp < 1 && !calm ? Math.sin(Math.PI * cp) * Math.PI * 2 * smooth(cp) : 0;
  const u = skin.material.userData.u;
  u.uKc.value.copy(st.kc); u.uHue.value = hue; u.uSat.value = st.mood === 'sad' ? 0.55 : 1;
  u.uGlow.value = cp > 0 && cp < 1 ? 0.12 * Math.sin(Math.PI * cp) : 0;
  u.uScale.value = 1;
  // lids take the skin colour, a touch darker
  tmpC.copy(st.kc); lidMat.color.copy(tmpC.multiplyScalar(0.9));
  if (hue) { const h = { h: 0, s: 0, l: 0 }; lidMat.color.getHSL(h); lidMat.color.setHSL((h.h + hue / (Math.PI * 2)) % 1, h.s, h.l); }
  // blinks: now and then, sometimes twice
  if (t > st.blinkAt) { st.blinkStart = t; st.blinkAt = t + 2200 + Math.random() * 4200; if (Math.random() < 0.2) st.blinkAt = t + 260; }
  const bt = (t - (st.blinkStart || -1e9)) / 190;
  const blink = calm ? 0 : bt > 0 && bt < 1 ? (bt < 0.4 ? bt / 0.4 : 1 - (bt - 0.4) / 0.6) : 0;
  pivot.updateMatrixWorld(true);
  const g = gazeTargets(k, st, t);
  for (const id of ['l', 'r']) {
    const e = eyes[id], est = st.eyes[id];
    aimEye(e, est, g.both || null, g.both ? null : g[id], dt, calm);
    // upper lid: from open (rolled back) to closed; it follows the eyeball's pitch a little
    const close = Math.min(1, Math.max(st.lid, blink));
    e.up.rotation.set(MathUtils.lerp(-1.25, 1.62, close) - est.p * 0.35, 0, 0);
    // lower lid rises into a smile when happy
    e.lo.rotation.set(MathUtils.lerp(1.4, 0.55, st.sq) + est.p * 0.25, 0, 0);
  }
  pivot.updateMatrixWorld(true);
  // catchlights stay put while the eyes move: they belong to the light, not to the eye
  for (const id of ['l', 'r']) {
    const e = eyes[id];
    e.socket.getWorldPosition(ew);
    ed.set(-0.35, 0.55, 1).normalize();
    const R = META.eyeR;
    e.glint.position.copy(e.socket.worldToLocal(ew.clone().addScaledVector(ed, R * 0.97)));
    e.glint2.position.copy(e.socket.worldToLocal(ew.clone().addScaledVector(ed.set(0.3, -0.3, 1).normalize(), R * 0.99)));
  }
}

// ---------- the page side ----------
function upgrade(svg) {
  if (svg._k3done) return;
  if (svg.parentElement?.closest('svg')) return;          // a Kin drawn inside another drawing stays 2D
  svg._k3done = true;
  const w = document.createElement('span');
  w.className = svg.getAttribute('class');
  w.setAttribute('aria-hidden', 'true');
  const cv = document.createElement('canvas');
  cv.className = 'kin3';
  svg.setAttribute('class', 'kart');
  svg.replaceWith(w);
  w.append(cv, svg);
  w._cv = cv;
  w._mouth = () => mouthOnScreen(w);
  kins.add(w);
}
function scan(root = document) {
  root.querySelectorAll?.('svg.kin').forEach(upgrade);
  for (const k of kins) if (!k.isConnected) kins.delete(k);
}
const mp = new Vector3();
function mouthOnScreen(k) {
  if (!ready || !k._k3) return null;
  const st = k._k3;
  pose(k, st, now(), 0);
  eyes.mouth.getWorldPosition(mp);
  mp.project(camera);
  const r = k._cv.getBoundingClientRect();
  return { x: r.left + (mp.x + 1) / 2 * r.width, y: r.top + (1 - mp.y) / 2 * r.height };
}

let last = 0, frameN = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (!ready || document.hidden) { last = t; return; }
  const dt = Math.min(1 / 30, (t - (last || t)) / 1000); last = t; frameN++;
  const dpr = Math.min(2, devicePixelRatio || 1);
  const vis = [];
  for (const k of kins) {
    if (!k.isConnected) { kins.delete(k); continue; }
    const r = k._cv.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
    vis.push([k, r]);
  }
  const busy = vis.length > 4;
  for (const [k, r] of vis) {
    const st = stateOf(k);
    const size = Math.min(BUF, Math.round(r.width * dpr));
    if (busy && r.width < 80 && (frameN + (st.seed | 0)) % 2) continue;
    const cv = k._cv;
    if (cv.width !== size) { cv.width = cv.height = size; }
    pose(k, st, t, busy && r.width < 80 ? dt * 2 : dt);
    renderer.setViewport(0, 0, size, size); renderer.setScissor(0, 0, size, size); renderer.setScissorTest(true);
    renderer.clear();
    renderer.render(scene, camera);
    const x = cv._ctx || (cv._ctx = cv.getContext('2d'));
    x.clearRect(0, 0, size, size);
    x.drawImage(renderer.domElement, 0, BUF - size, size, size, 0, 0, size, size);
    if (!k.dataset.k3) k.dataset.k3 = '1';
  }
}

function webglOk() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

export function start() {
  if (start.done || !webglOk()) return;
  start.done = true;
  scan();
  const mo = new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches?.('svg.kin')) upgrade(n); else scan(n); } });
  mo.observe(document.body, { childList: true, subtree: true });
  init().then(() => requestAnimationFrame(frame)).catch(e => {
    console.warn('Kin 3D unavailable', e);
    // give the 2D Kins back
    mo.disconnect();
    for (const k of kins) { const svg = k.querySelector('svg.kart'); if (svg) { svg.setAttribute('class', k.getAttribute('class')); k.replaceWith(svg); } }
    kins.clear();
  });
}
start();
