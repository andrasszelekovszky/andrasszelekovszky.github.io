// Kin in 3D. One WebGL renderer draws every Kin on screen into its own small canvas, so there is
// one GPU context however many Kins a page shows. The model (kin.glb) is sculpted and rigged in
// Blender; everything alive (breathing, the two independent eyes, blinks, the head turning to
// you, the tail, the colour change, moods) is driven here, every frame, by springs.
// Built with esbuild into js/kin3d.js. The SVG Kin stays underneath as the fallback.
import {
  WebGLRenderer, Scene, Box3, PerspectiveCamera, Group, Mesh, SphereGeometry, PlaneGeometry, MeshPhysicalMaterial,
  MeshBasicMaterial, CanvasTexture, HemisphereLight, DirectionalLight, Color, Vector3, Quaternion, Euler,
  PMREMGenerator, NeutralToneMapping, SRGBColorSpace, MathUtils, Vector2, Raycaster, Plane, DoubleSide,
  BufferGeometry, Float32BufferAttribute, CatmullRomCurve3, MeshStandardMaterial, RepeatWrapping, CircleGeometry,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const META = __KIN_META__;
const BASE_YAW = MathUtils.degToRad(-132);   // at rest Kin looks to the left, a little towards you
const FACE_YAW = MathUtils.degToRad(44);     // turning this far brings his face to you
const BUF = 512;                              // the shared drawing buffer
const OVER = 1.3;                             // canvases overhang their box by 15% each side
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const UP = new Vector3(0, 1, 0), FWD = new Vector3(1, 0, 0), SIDE = new Vector3(0, 0, 1);
const v3 = a => new Vector3(a[0], a[1], a[2]);

let renderer, scene, camera, pivot, model, skin, eyes = {}, bones = {}, rest = {}, leaves = [], ready = false;
const kins = new Set();

// ---------- springs ----------
function spring(o, k, target, dt, stiff = 120, damp = 16) {
  const vk = k + '_v';
  const v = (o[vk] || 0) + ((target - o[k]) * stiff - (o[vk] || 0) * damp) * dt;
  o[vk] = v; o[k] += v * dt;
}

// ---------- the skin shader: colour from paint masks, fine scales, the colour wave ----------
const SKIN_HEAD = `
uniform vec3 uKc; uniform vec3 uBand; uniform vec3 uStripe; uniform vec3 uBelly; uniform float uHue; uniform float uSat; uniform float uScale; uniform float uGlow;
varying vec4 vMask; varying vec3 vRest;
vec3 hue3(vec3 c, float h) {
  const vec3 k = vec3(0.57735);
  float ca = cos(h);
  return c * ca + cross(k, c) * sin(h) + k * dot(k, c) * (1.0 - ca);
}
const vec3 LW = vec3(0.2126, 0.7152, 0.0722);
vec3 tn(vec3 c) { c = max(hue3(c, uHue), vec3(0.0)); return mix(vec3(dot(c, LW)), c, uSat * 0.92); }
vec3 hash3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453);
}
// cell noise: distance to the nearest cell centre, the gap to the second, and the cell's own random value
vec4 cell(vec3 p) {
  vec3 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0; float id = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(float(x), float(y), float(z)); vec3 h = hash3(i + g); vec3 r = g + 0.15 + h * 0.7 - f; float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = h.z; } else if (d < d2) { d2 = d; }
  }
  return vec4(sqrt(d1), sqrt(d2) - sqrt(d1), id, 0.0);
}
`;
function skinMaterial() {
  const m = new MeshPhysicalMaterial({ roughness: 0.52, metalness: 0, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new Color('#ffffff'), clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.3 });
  m.userData.u = { uKc: { value: new Color('#2fcf6b') }, uBand: { value: new Color('#0f6f78') }, uStripe: { value: new Color('#fff1b0') }, uBelly: { value: new Color('#eaf8dc') }, uHue: { value: 0 }, uSat: { value: 1 }, uScale: { value: 1 }, uGlow: { value: 0 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 color;\nvarying vec4 vMask; varying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMask = color; vRest = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + SKIN_HEAD)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `
        vec3 kc = pow(tn(uKc), vec3(1.2)) * 0.82;
        // a chameleon's palette: his colour, darker and shifted towards blue in the bands,
        // cream stripes, a pale belly, and speckles
        vec3 belly = tn(uBelly) * 0.9;
        vec3 band = pow(tn(uBand), vec3(1.1)) * 0.85;
        vec3 cream = tn(uStripe) * 0.93;
        vec3 col = kc * (0.92 + 0.16 * smoothstep(0.3, 0.7, vRest.z * 0.0 + vRest.y));
        col = mix(col, belly, vMask.r);
        col = mix(col, band, vMask.g);
        col = mix(col, cream, vMask.a);
        float fw1 = length(fwidth(vRest * 16.0));
        float near1 = 1.0 - smoothstep(0.3, 0.7, fw1);
        vec4 sp = cell(vRest * 16.0);
        float spot = (1.0 - smoothstep(0.1, 0.19, sp.x)) * step(sp.z, 0.12) * (1.0 - vMask.r) * (1.0 - vMask.g) * near1;
        col = mix(col, mix(cream, kc, 0.35), spot * 0.7);
        vec4 fr = cell(vRest * 37.0 + 11.0);
        float freckle = (1.0 - smoothstep(0.08, 0.15, fr.x)) * step(fr.z, 0.06) * (1.0 - vMask.r) * (1.0 - vMask.a) * near1;
        col = mix(col, band * 0.8, freckle * 0.7);
        vec4 gr = cell(vRest * 95.0);
        float fw = length(fwidth(vRest * 95.0));
        float sk = uScale * (1.0 - smoothstep(0.3, 0.6, fw)) * (1.0 - vMask.b);
        col *= mix(1.0, 0.93 + 0.07 * smoothstep(0.0, 0.25, gr.y), sk);
        vec4 tb = cell(vRest * 30.0 + 5.0);
        float tub = (1.0 - smoothstep(0.08, 0.2, tb.x)) * step(0.82, tb.z) * near1 * (1.0 - vMask.r);
        col = mix(col, col * 1.18 + 0.03, tub * 0.6);
        col = mix(col, vec3(0.05, 0.07, 0.09), vMask.b);
        vec4 diffuseColor = vec4(col, opacity);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float h = smoothstep(0.0, 0.25, gr.y) * sk * 0.5 + tub * 1.2;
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
// A chameleon's eye is a turret: a ball of skin that swivels on its own, with a small opening
// for the pupil. The opening closes to blink.
const TUR_HEAD = `uniform vec3 uKc; uniform vec3 uBand; uniform vec3 uStripe; uniform float uHue; uniform float uSat; uniform float uAp; varying vec3 vP;
vec3 hue3(vec3 c, float h) { const vec3 k = vec3(0.57735); float ca = cos(h); return c * ca + cross(k, c) * sin(h) + k * dot(k, c) * (1.0 - ca); }`;
function turretMaterial() {
  const m = new MeshPhysicalMaterial({ roughness: 0.5, sheen: 0.3, sheenColor: new Color('#ffffff'), clearcoat: 0.15, side: DoubleSide, envMapIntensity: 0.35 });
  m.userData.u = { uKc: { value: new Color('#2fcf6b') }, uBand: { value: new Color('#0f6f78') }, uStripe: { value: new Color('#fff1b0') }, uHue: { value: 0 }, uSat: { value: 1 }, uAp: { value: 0.62 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + TUR_HEAD)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `
        vec3 q = normalize(vP);
        float ang = acos(clamp(q.z, -1.0, 1.0));
        if (ang < uAp) discard;
        const vec3 LW = vec3(0.2126, 0.7152, 0.0722);
        vec3 kc = max(hue3(uKc, uHue), vec3(0.0)); kc = pow(mix(vec3(dot(kc, LW)), kc, uSat * 0.92), vec3(1.2)) * 0.82;
        vec3 bd = max(hue3(uBand, uHue), vec3(0.0)); bd = pow(mix(vec3(dot(bd, LW)), bd, uSat * 0.92), vec3(1.1)) * 0.85;
        vec3 cr = max(hue3(uStripe, uHue), vec3(0.0)); cr = mix(vec3(dot(cr, LW)), cr, uSat * 0.92) * 0.93;
        // rings of granules around the opening, a darker lid rim, a pale band
        float rings = 0.5 + 0.5 * cos(ang * 26.0);
        vec3 col = kc * (0.86 + 0.14 * rings);
        col = mix(col, bd, smoothstep(0.85, 1.3, ang) * (1.0 - smoothstep(1.3, 1.6, ang)) * 0.55);
        col = mix(col, cr, smoothstep(1.7, 2.0, ang) * 0.5);
        col *= mix(0.55, 1.0, smoothstep(uAp, uAp + 0.09, ang));
        if (!gl_FrontFacing) col = kc * 0.15;
        vec4 diffuseColor = vec4(col, opacity);`);
  };
  return m;
}
function buildEye(side, head) {
  const C = v3(META.eyeC[side]), N = v3(META.eyeN[side]).normalize(), R = META.eyeR;
  const socket = new Group();
  socket.position.copy(C);
  socket.up.set(0, 1, 0);
  socket.lookAt(C.clone().add(N));
  model.add(socket); model.updateMatrixWorld(true);
  head.attach(socket);
  const ball = new Group(); socket.add(ball);                 // the turret swivels: everything below turns with it
  const tg = new SphereGeometry(R, 48, 32); tg.rotateX(Math.PI / 2);
  const tm = turretMaterial();
  ball.add(new Mesh(tg, tm));
  const g = new SphereGeometry(R * 0.86, 40, 24); g.rotateX(Math.PI / 2);
  const eyeM = new MeshPhysicalMaterial({ map: eyeTexture(), roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.1 });
  ball.add(new Mesh(g, eyeM));
  const glint = new Mesh(new SphereGeometry(R * 0.11, 12, 8), new MeshBasicMaterial({ color: 0xffffff }));
  glint.position.set(-R * 0.2, R * 0.24, R * 0.84); ball.add(glint);
  const glint2 = new Mesh(new SphereGeometry(R * 0.05, 10, 6), new MeshBasicMaterial({ color: 0xffffff }));
  glint2.position.set(R * 0.2, -R * 0.16, R * 0.85); ball.add(glint2);
  return { socket, ball, tm, side: +side };
}

// ---------- the branch and its leaves ----------
const gl = (x, y, z) => new Vector3(x, z, -y);                  // Blender axes to the model's
function barkTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#7a5434'; x.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 90; i++) {
    const yy = Math.random() * 64, l = 20 + Math.random() * 90, xx = Math.random() * 256;
    x.strokeStyle = Math.random() < 0.5 ? 'rgba(60,38,22,.75)' : 'rgba(150,112,76,.55)';
    x.lineWidth = 1 + Math.random() * 2.2;
    x.beginPath(); x.moveTo(xx, yy); x.bezierCurveTo(xx + l / 3, yy + (Math.random() - .5) * 6, xx + 2 * l / 3, yy + (Math.random() - .5) * 6, xx + l, yy); x.stroke();
  }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace;
  return t;
}
function tube(points, radius, segs = 60, radial = 14, bark) {
  const curve = new CatmullRomCurve3(points, false, 'centripetal');
  const fr = curve.computeFrenetFrames(segs, false);
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, P = curve.getPointAt(t), r = radius(t);
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2;
      const wob = 1 + 0.05 * Math.sin(t * 37 + j * 1.7) + 0.03 * Math.sin(t * 91 + j * 3.1);
      const n = fr.normals[i].clone().multiplyScalar(Math.cos(a)).add(fr.binormals[i].clone().multiplyScalar(Math.sin(a)));
      const q = P.clone().addScaledVector(n, r * wob);
      pos.push(q.x, q.y, q.z); uv.push(t * curve.getLength() * 3.2, j / radial);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new Mesh(g, bark);
  m.userData.curve = curve;
  return m;
}
function leafGeometry(L = 0.2, W = 0.075) {
  const pos = [], uv = [], idx = [], NU = 6, NV = 12;
  for (let i = 0; i <= NV; i++) for (let j = 0; j <= NU; j++) {
    const v = i / NV, u = j / NU - 0.5;
    const w = Math.pow(Math.sin(Math.PI * Math.min(1, v * 1.08)), 0.85) * (1 - 0.15 * v);
    const x = u * 2 * w * W, y = v * L;
    const z = -Math.pow(u * 2 * w, 2) * W * 0.35 + v * v * L * 0.18;     // cupped, and bending back at the tip
    pos.push(x, y, z); uv.push(j / NU, v);
  }
  for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) {
    const a = i * (NU + 1) + j, b = a + NU + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function leafTexture(base, light) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, base); g.addColorStop(1, light);
  x.fillStyle = g; x.fillRect(0, 0, 64, 128);
  x.strokeStyle = 'rgba(255,255,230,.55)'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(32, 128); x.lineTo(32, 6); x.stroke();
  x.lineWidth = 1.1; x.strokeStyle = 'rgba(255,255,230,.3)';
  for (let i = 0; i < 7; i++) { const y = 110 - i * 15; x.beginPath(); x.moveTo(32, y); x.quadraticCurveTo(44, y - 6, 60, y - 16); x.moveTo(32, y); x.quadraticCurveTo(20, y - 6, 4, y - 16); x.stroke(); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  return t;
}
function buildBranch() {
  const zb = META.zb, rb = META.rb, bark = new MeshStandardMaterial({ map: barkTexture(), roughness: 0.92, envMapIntensity: 0.25 });
  bark.bumpMap = bark.map; bark.bumpScale = 2.2;
  const group = new Group();
  const main = tube([gl(-0.72, 0.03, zb - 0.03), gl(-0.6, 0, zb), gl(-0.3, 0, zb), gl(0.0, 0, zb), gl(0.3, 0, zb), gl(0.5, 0, zb + 0.004), gl(0.66, -0.02, zb + 0.025), gl(0.78, -0.04, zb + 0.065)],
    t => (t < 0.08 ? 0.044 : rb) * (1 - Math.pow(Math.max(0, t - 0.7) / 0.3, 1.6) * 0.62), 80, 16, bark);
  group.add(main);
  // the cut end shows the wood
  const cap = new Mesh(new CircleGeometry(0.044, 18), new MeshStandardMaterial({ color: 0xc89a66, roughness: 0.8 }));
  const c0 = main.userData.curve.getPointAt(0), c1 = main.userData.curve.getPointAt(0.01);
  cap.position.copy(c0); cap.lookAt(c0.clone().sub(c1).add(c0)); group.add(cap);
  const twigA = tube([gl(0.55, 0, zb + 0.02), gl(0.63, 0.07, zb + 0.12), gl(0.7, 0.13, zb + 0.24), gl(0.74, 0.16, zb + 0.31)], t => 0.017 * (1 - t * 0.6), 24, 8, bark);
  const twigB = tube([gl(-0.6, 0, zb + 0.02), gl(-0.68, -0.05, zb + 0.12), gl(-0.74, -0.1, zb + 0.22), gl(-0.77, -0.13, zb + 0.28)], t => 0.015 * (1 - t * 0.6), 24, 8, bark);
  group.add(twigA, twigB);
  const greens = [['#3f8a2e', '#8cc44c'], ['#2f7a3a', '#6fb15a'], ['#5b9a2a', '#b6d65a']];
  const mats = greens.map(([b, l]) => new MeshStandardMaterial({ map: leafTexture(b, l), side: DoubleSide, roughness: 0.6, envMapIntensity: 0.4 }));
  const lg = leafGeometry();
  const place = (curve, t, yaw, pitch, roll, scale, mi) => {
    const P = curve.getPointAt(t);
    const holder = new Group(); holder.position.copy(P);
    holder.rotation.set(pitch, yaw, roll, 'YXZ');
    const leaf = new Mesh(lg, mats[mi % mats.length]); leaf.scale.setScalar(scale);
    holder.add(leaf); group.add(holder);
    leaves.push({ holder, base: holder.rotation.clone(), ph: Math.random() * 6.28, amp: 0.05 + Math.random() * 0.05 });
  };
  const A = twigA.userData.curve, B = twigB.userData.curve, M = main.userData.curve;
  place(A, 1, 0.3, -0.25, -0.5, 1.0, 0); place(A, 0.98, -0.9, -0.1, 0.6, 0.85, 1); place(A, 0.7, 1.6, 0.5, -0.9, 0.7, 2); place(A, 0.45, -1.8, 0.4, 0.9, 0.62, 0);
  place(B, 1, 2.6, -0.2, 0.4, 0.95, 1); place(B, 0.95, 1.2, 0.1, -0.7, 0.8, 2); place(B, 0.6, -2.2, 0.6, 0.8, 0.6, 0);
  place(M, 1, 0.9, 1.25, 0.3, 0.7, 2); place(M, 0.96, 2.4, 1.05, -0.4, 0.55, 1); place(M, 0.04, -2.0, 1.15, 0.5, 0.6, 0);
  return group;
}

// ---------- loading ----------
async function init() {
  const cv = document.createElement('canvas'); cv.width = BUF; cv.height = BUF;
  renderer = new WebGLRenderer({ canvas: cv, alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'default' });
  renderer.debug.onShaderError = (g, prog, vs, fs) => fail('shader ' + ((g.getShaderInfoLog(fs) || g.getShaderInfoLog(vs) || g.getProgramInfoLog(prog) || '').slice(0, 160)));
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
  pivot.add(buildBranch());
  pivot.rotation.y = BASE_YAW;
  fitCamera();
  ready = true;
}

// Frames Kin and his branch, whatever their shape: centre of the box, distance to fit it.
function fitCamera() {
  pivot.updateMatrixWorld(true);
  const box = new Box3().setFromObject(pivot, true), c = box.getCenter(new Vector3()), sz = box.getSize(new Vector3());
  const half = Math.max(sz.x, sz.y * 1.0) * 0.5 * 1.1 + 0.03;
  const d = half / Math.tan(MathUtils.degToRad(camera.fov / 2)) + sz.z * 0.5;
  camera.position.set(c.x, c.y + d * 0.09, c.z + d);
  camera.lookAt(c.x, c.y + 0.01, c.z);
  plane.constant = -(c.z + sz.z * 0.5);
}

// ---------- colours ----------
const DEF = ['#2fcf6b', '#0f6f78', '#fff1b0', '#eaf8dc'];
function palette(arr) {
  const c = (v, d) => { try { return new Color(v || d); } catch { return new Color(d); } };
  return { kc: c(arr[0], DEF[0]), band: c(arr[1], DEF[1]), stripe: c(arr[2], DEF[2]), belly: c(arr[3], DEF[3]) };
}
const mixPal = (a, b, w) => ({ kc: a.kc.clone().lerp(b.kc, w), band: a.band.clone().lerp(b.band, w), stripe: a.stripe.clone().lerp(b.stripe, w), belly: a.belly.clone().lerp(b.belly, w) });
function pickShow(curKey) {
  const all = (window.KIN_SCHEMES || []).filter(k => !curKey.startsWith(k.kc));
  if (all.length < 2) return [palette(['#1a7fe8', '#0d3b8c', '#c8ecff', '#e2f2ff']), palette(['#ff5fa2', '#8c1f6c', '#ffe1f1', '#ffe9f3'])];
  const a = all[Math.floor(Math.random() * all.length)];
  let b = all[Math.floor(Math.random() * all.length)]; if (b === a) b = all[(all.indexOf(a) + 3) % all.length];
  return [a, b].map(k => palette([k.kc, k.band, k.stripe, k.belly]));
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
    const rnd = () => Math.random() < 0.3 ? null : [Math.random() * 2.2 - 1.1, Math.random() * 1.2 - 0.55];
    const a = rnd(), b = Math.random() < 0.25 ? a : rnd();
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
  y = MathUtils.clamp(y, -1.25, 1.25); p = MathUtils.clamp(p, -0.75, 0.75);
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
  bones.hips.position.y += (hop * 0.045 + bounce * 0.02);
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
  // the tail holds the branch: only its first part breathes and sways
  for (let i = 0; i < 3; i++) {
    const a = calm ? 0 : Math.sin(t / 900 - i * 0.5 + s) * 0.018 + hop * 0.04 * (i === 0 ? 1 : -0.5);
    rot(`tail${i}`, SIDE, -a);
  }
  for (const l of leaves) {
    const w = calm ? 0 : Math.sin(t / 1100 + l.ph) * l.amp + Math.sin(t / 430 + l.ph * 2) * l.amp * 0.3;
    l.holder.rotation.set(l.base.x + w, l.base.y, l.base.z + w * 0.6, 'YXZ');
  }
  // wave hello with the front leg
  const wv = (t - st.waveAt) / 1500;
  if (wv > 0 && wv < 1 && !calm) {
    const env = smooth(Math.min(1, wv * 4)) * smooth(Math.min(1, (1 - wv) * 4));
    rot('FL_up', FWD, -1.25 * env); rot('FL_up', SIDE, 0.5 * env);
    rot('FL_low', SIDE, (0.6 + 0.45 * Math.sin(wv * Math.PI * 8)) * env);
  }
  // colour: his language's combination; when happy he runs through two others and comes back
  if (!st.kcAt || t - st.kcAt > 500) {
    st.kcAt = t;
    const cs = getComputedStyle(k), g = n => cs.getPropertyValue(n).trim();
    const key = [g('--kc'), g('--kband'), g('--kstripe'), g('--kbelly')].join('|');
    if (key !== st.palKey) { st.palKey = key; st.pal = palette(key.split('|')); }
  }
  const cp = (t - st.chromaAt) / 2000;
  let P = st.pal;
  if (cp > 0 && cp < 1 && !calm) {
    if (!st.show || st.showAt !== st.chromaAt) { st.showAt = st.chromaAt; st.show = pickShow(st.palKey); }
    const seq = [st.pal, st.show[0], st.show[1], st.pal], f = cp * 3, i = Math.min(2, Math.floor(f)), w = smooth(f - i);
    P = mixPal(seq[i], seq[i + 1], w);
  }
  const u = skin.material.userData.u;
  u.uKc.value.copy(P.kc); u.uBand.value.copy(P.band); u.uStripe.value.copy(P.stripe); u.uBelly.value.copy(P.belly);
  u.uHue.value = 0; u.uSat.value = st.mood === 'sad' ? 0.5 : 1;
  u.uGlow.value = cp > 0 && cp < 1 ? 0.1 * Math.sin(Math.PI * cp) : 0;
  u.uScale.value = 1;
  const hue = 0;
  // blinks: now and then, sometimes twice
  if (t > st.blinkAt) { st.blinkStart = t; st.blinkAt = t + 2200 + Math.random() * 4200; if (Math.random() < 0.2) st.blinkAt = t + 260; }
  const bt = (t - (st.blinkStart || -1e9)) / 190;
  const blink = calm ? 0 : bt > 0 && bt < 1 ? (bt < 0.4 ? bt / 0.4 : 1 - (bt - 0.4) / 0.6) : 0;
  pivot.updateMatrixWorld(true);
  const g = gazeTargets(k, st, t);
  for (const id of ['l', 'r']) {
    const e = eyes[id], est = st.eyes[id];
    aimEye(e, est, g.both || null, g.both ? null : g[id], dt, calm);
    // the opening: wide when awake, narrower when sad or smiling, shut for a blink
    const open = 0.62 * (1 - Math.min(1, Math.max(st.lid * 0.9 + st.sq * 0.35, blink)));
    const u2 = e.tm.userData.u;
    u2.uAp.value = Math.max(0.001, open); u2.uKc.value.copy(P.kc); u2.uBand.value.copy(P.band); u2.uStripe.value.copy(P.stripe); u2.uHue.value = hue; u2.uSat.value = u.uSat.value;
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

let last = 0, frameN = 0, dead = false, seen = 0, blanks = 0;
function frame(t) {
  if (dead) return;
  requestAnimationFrame(frame);
  if (!ready || document.hidden) { last = t; return; }
  try { draw(t); } catch (e) { fail('frame ' + (e?.message || e)); }
}
function drawn(x, size) {
  // a quick look at the pixels: did anything land on the canvas?
  const d = x.getImageData(0, 0, size, size).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 64) if (d[i] > 8) n++;
  return n > 20;
}
function draw(t) {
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
    if (size < 8) continue;
    if (busy && r.width < 80 && (frameN + (st.seed | 0)) % 2) continue;
    const cv = k._cv;
    if (cv.width !== size) { cv.width = cv.height = size; }
    pose(k, st, t, busy && r.width < 80 ? dt * 2 : dt);
    renderer.setViewport(0, 0, size, size); renderer.setScissor(0, 0, size, size); renderer.setScissorTest(true);
    renderer.clear();
    renderer.render(scene, camera);
    const x = cv._ctx || (cv._ctx = cv.getContext('2d', { willReadFrequently: false }));
    x.clearRect(0, 0, size, size);
    x.drawImage(renderer.domElement, 0, BUF - size, size, size, 0, 0, size, size);
    if (!k.dataset.k3) {
      if (drawn(x, size)) {
        k.dataset.k3 = '1';
        if (!seen++) report(true);
      } else if (++blanks > 12 && !seen) return fail('blank canvas');
    }
  }
}
function report(ok, reason = '') {
  let gpu = '';
  try { const g = renderer?.getContext(), e = g?.getExtension('WEBGL_debug_renderer_info'); gpu = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g?.getParameter(g.RENDERER) || ''; } catch { /* no gpu name */ }
  try { localStorage.setItem('kl.k3', ok ? 'on' : `off: ${reason}`.slice(0, 120)); } catch { /* private mode */ }
  dispatchEvent(new CustomEvent('kin3d', { detail: { ok, reason: String(reason).slice(0, 300), gpu: String(gpu).slice(0, 80), webgl2: !!renderer?.capabilities?.isWebGL2 } }));
}
let mo = null;
function fail(reason) {
  if (dead) return;
  dead = true;
  console.warn('Kin 3D off:', reason);
  mo?.disconnect();
  // give the 2D Kins back
  for (const k of kins) { const svg = k.querySelector('svg.kart'); if (svg) { svg.setAttribute('class', k.getAttribute('class')); svg._k3done = true; k.replaceWith(svg); } }
  kins.clear();
  report(false, reason);
}

function webglOk() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

export function start() {
  if (start.done) return;
  if (!webglOk()) { start.done = true; try { localStorage.setItem('kl.k3', 'off: no WebGL'); } catch {} dispatchEvent(new CustomEvent('kin3d', { detail: { ok: false, reason: 'no WebGL' } })); return; }
  start.done = true;
  scan();
  mo = new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches?.('svg.kin')) upgrade(n); else scan(n); } });
  mo.observe(document.body, { childList: true, subtree: true });
  init().then(() => requestAnimationFrame(frame)).catch(e => fail('init ' + (e?.message || e)));
}
start();
