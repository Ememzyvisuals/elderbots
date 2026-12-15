import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadBot, brains } from 'elderbots/brains/open.js';
import { eras } from './eras.js';
import { EraScreen } from './screens.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const stage = $('stage');

// ---------- the room ----------
// if the browser cannot draw 3D, the chat still works and the stage says why
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.82;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
} catch { renderer = null; }
const NO_3D = 'This browser cannot show the 3D machine, but you can still chat below.';
if (!renderer) stage.classList.add('no3d');

const scene = new THREE.Scene();
scene.background = new THREE.Color('#12110f');
scene.fog = new THREE.Fog('#12110f', 4, 11);
// the room follows the page: a warm studio in light mode, a dark gallery in dark mode
if (renderer) scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.22;

const camera = new THREE.PerspectiveCamera(32, 1, 0.02, 40);

const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshStandardMaterial({ color: '#1d1b18', roughness: 0.92 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

// a museum plinth for the desk machines (the Teletype stands on its own stand)
const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.74, 0.8), new THREE.MeshStandardMaterial({ color: '#34302a', roughness: 0.85 }));
plinth.position.y = 0.37; plinth.castShadow = true; plinth.receiveShadow = true; scene.add(plinth);

const hemi = new THREE.HemisphereLight('#fff4e0', '#14120f', 0.22);
scene.add(hemi);
function roomTheme() {
  const light = document.documentElement.dataset.theme !== 'dark';
  const back = light ? '#ddd5c6' : '#0d0c0b';
  scene.background.set(back); scene.fog.color.set(back);
  scene.fog.near = light ? 5 : 4; scene.fog.far = light ? 14 : 11;
  floor.material.color.set(light ? '#cfc6b5' : '#1d1b18');
  plinth.material.color.set(light ? '#8f8677' : '#34302a');
  hemi.intensity = light ? 0.55 : 0.22;
  hemi.groundColor.set(light ? '#8a8172' : '#14120f');
  scene.environmentIntensity = light ? 0.32 : 0.22;
}
roomTheme();
new MutationObserver(roomTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
const spot = new THREE.SpotLight('#fff1dc', 30, 8, Math.PI / 7, 0.6, 1.6);
spot.position.set(0.9, 3.4, 1.8); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004; spot.shadow.radius = 4;
scene.add(spot, spot.target);
const rim = new THREE.DirectionalLight('#9fb4d8', 0.9); rim.position.set(-2, 2.5, -2.5); scene.add(rim);
const glow = new THREE.PointLight('#5dff8f', 0, 1.4, 2); scene.add(glow);

// ---------- machines ----------
const loader = new GLTFLoader();
const cache = new Map();
async function machine(era) {
  if (cache.has(era.id)) return cache.get(era.id);
  const gltf = await loader.loadAsync(era.model);
  const root = gltf.scene;
  let screenMesh = null;
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    if (o.name === 'Screen' || o.material?.name === 'Screen') screenMesh = o;
    else if (o.material?.name === 'Lid') { o.material.transparent = true; o.material.depthWrite = false; o.castShadow = false; }
  });
  const item = { root, screenMesh };
  cache.set(era.id, item);
  return item;
}

// ---------- state ----------
let era = eras[0];
let lang = 'original';
let bot = null;
let screen = null;
let current = null;
let busyTimer = 0;
const aim = { target: new THREE.Vector3(), pos: new THREE.Vector3() };
// how the visitor is looking: turn (yaw), tilt (pitch) and how far away (zoom, 1 = the whole machine)
const view = { yaw: 0, pitch: 0, zoom: 1, base: { target: new THREE.Vector3(), radius: 1, yaw: 0, pitch: 0 }, close: { target: new THREE.Vector3(), radius: 0.5 } };
const ZOOM_MIN = 0.32, ZOOM_MAX = 1.5;

function frame(item) {
  const box = new THREE.Box3().setFromObject(item.root);
  const size = box.getSize(new THREE.Vector3());
  const target = new THREE.Vector3();
  if (item.screenMesh) new THREE.Box3().setFromObject(item.screenMesh).getCenter(target); else box.getCenter(target);
  target.y += era.view.aim * size.y;
  const dist = era.view.distance * Math.max(size.y, size.x) + 0.35;
  const off = new THREE.Vector3(dist * 0.18, dist * (0.12 + era.view.lift), dist);
  view.base.target.copy(target);
  view.base.radius = off.length();
  view.base.yaw = Math.atan2(off.x, off.z);
  view.base.pitch = Math.asin(off.y / off.length());
  // the close-up looks straight at the screen or the paper, filling most of the view
  const sb = new THREE.Box3();
  if (item.screenMesh) sb.setFromObject(item.screenMesh); else sb.copy(box);
  const ss = sb.getSize(new THREE.Vector3());
  sb.getCenter(view.close.target);
  if (era.screen === 'paper') view.close.target.y = sb.min.y + Math.min(ss.y * 0.35, 0.16);
  const w = era.screen === 'paper' ? Math.max(ss.x * 1.6, 0.3) : ss.x * 1.18;
  const h = era.screen === 'paper' ? 0.36 : ss.y * 1.3;
  const half = Math.max(h / 2, w / 2 / camera.aspect);
  view.close.radius = half / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  // keep the newest printed line, just above the platen, in the middle of the close-up
  if (era.screen === 'paper') view.close.target.y = sb.min.y + 0.04;
  resetView();
  spot.target.position.copy(target);
}

function resetView() { view.yaw = view.base.yaw; view.pitch = view.base.pitch; view.zoom = 1; updateAim(); }
function setZoom(z) { view.zoom = THREE.MathUtils.clamp(z, ZOOM_MIN, ZOOM_MAX); updateAim(); }
// zoom slides the camera from the whole machine towards the screen close-up
function updateAim() {
  const t = THREE.MathUtils.clamp((1 - view.zoom) / (1 - ZOOM_MIN), 0, 1);
  const k = t * t * (3 - 2 * t);
  aim.target.lerpVectors(view.base.target, view.close.target, k);
  const radius = view.zoom >= 1 ? view.base.radius * view.zoom : THREE.MathUtils.lerp(view.base.radius, view.close.radius, k);
  const yaw = THREE.MathUtils.lerp(view.yaw, view.yaw * 0.4, k), pitch = THREE.MathUtils.lerp(view.pitch, Math.min(view.pitch, 0.12), k);
  aim.pos.set(
    aim.target.x + radius * Math.cos(pitch) * Math.sin(yaw),
    aim.target.y + radius * Math.sin(pitch),
    aim.target.z + radius * Math.cos(pitch) * Math.cos(yaw),
  );
  const zt = document.getElementById('closeup-text');
  const label = view.zoom < 0.6 ? 'Whole machine' : 'Close up';
  if (zt) { zt.textContent = label; zt.parentElement.setAttribute('aria-label', label); }
}

function botLabel() { return era.names[lang]; }

async function enter(next, nextLang = lang) {
  const changing = next !== era || !current;
  era = next; lang = nextLang;
  document.querySelectorAll('.era').forEach((b) => {
    b.setAttribute('aria-current', String(b.dataset.id === era.id));
    const e = eras.find((x) => x.id === b.dataset.id);
    b.querySelector('.bot').textContent = e.names[lang];
    b.setAttribute('aria-label', `${e.id}, ${e.names[lang]} on the ${e.machine}`);
  });
  $('transcript').replaceChildren();
  document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  $('year').textContent = era.id;
  $('who').textContent = botLabel();
  $('machine').textContent = era.machine;
  $('blurb').textContent = era.blurb;
  $('say').placeholder = `Type to ${botLabel()}`;
  $('status').textContent = 'Loading the machine';
  $('say').disabled = true;

  try {
    const [item] = await Promise.all([machine(era), document.fonts.ready]);
    if (changing) {
      if (current) scene.remove(current.root);
      current = item; scene.add(item.root);
      const onStand = era.screen === 'paper';
      plinth.visible = !onStand;
      item.root.position.set(0, onStand ? 0 : 0.74, 0);
      item.root.updateMatrixWorld(true);
    }
    // the screen texture for this bot
    screen = new EraScreen(era.screen, { botName: botLabel(), cps: era.cps });
    const tex = new THREE.CanvasTexture(screen.canvas);
    tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = !!era.flipY; // glTF UVs put v=0 at the top tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (era.screen === 'paper') {
      current.screenMesh.material = new THREE.MeshStandardMaterial({ map: tex, color: '#dcd8ce', roughness: 0.95, side: THREE.DoubleSide });
      glow.intensity = 0;
    } else {
      current.screenMesh.material = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: tex, emissiveIntensity: 1.2, roughness: 0.45, metalness: 0, envMapIntensity: 0.2 });
      glow.color.set({ green: '#5dff8f', dos: '#3b4dff', win95: '#47b3b3' }[era.screen]);
      glow.intensity = 0;
    }
    screen.texture = tex;
    const c = new THREE.Box3().setFromObject(current.screenMesh).getCenter(new THREE.Vector3());
    glow.position.set(c.x, c.y, c.z + 0.25);
    frame(current);
    if (changing) { camera.position.copy(aim.pos).add(new THREE.Vector3(0.25, 0.1, 0.6)); }
  } catch (err) { console.error(err); screen = null; }

  const id = era.bots[lang];
  $('character').textContent = `${botLabel()}: ${brains[id].character}.`;
  if (id.startsWith('alice')) $('status').textContent = 'Loading A.L.I.C.E., about 7 MB';
  bot = await loadBot(id);
  $('status').textContent = renderer ? '' : NO_3D;
  $('say').disabled = false;
  const hello = bot.greeting();
  if (hello) botSays(hello);
  // on a phone, focusing would pop the keyboard over the machine
  if (matchMedia('(pointer: fine)').matches) $('say').focus({ preventScroll: true });
}

function logLine(who, text) {
  const p = document.createElement('p');
  p.className = `msg ${who}`;
  const b = document.createElement('b'); b.textContent = who === 'you' ? 'You' : botLabel();
  p.append(b, document.createTextNode(text));
  const log = $('transcript'); log.append(p);
  // a long answer shows from its first line, a short one sits at the bottom
  log.scrollTop = p.offsetHeight > log.clientHeight - 16 ? p.offsetTop - 8 : log.scrollHeight;
}

function speak(text) {
  if (!era.speaks || !text || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text.toLowerCase());
  u.rate = 0.9; u.pitch = 0.6;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}

function botSays(text) {
  screen?.say('bot', text);
  speak(bot?.lastSpoken !== undefined ? (bot.lastSpoken || text) : null);
  logLine('bot', text);
}

$('talk').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('say').value.trim();
  if (!text || !bot) return;
  if (screen?.busy) screen.finish();
  $('say').value = ''; screen?.setDraft('');
  screen?.say('you', text);
  logLine('you', text);
  const reply = bot.respond(text);
  // a short pause, as if the machine were thinking
  clearTimeout(busyTimer);
  busyTimer = setTimeout(() => botSays(reply), era.screen === 'paper' ? 650 : 350);
});
$('say').addEventListener('input', () => screen?.setDraft($('say').value));
$('restart').addEventListener('click', () => enter(era, lang));
document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { if (b.dataset.lang !== lang) enter(era, b.dataset.lang); }));

for (const e of eras) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'era'; b.dataset.id = e.id;
  b.innerHTML = `<span class="year">${e.id}</span><span class="bot">${e.names.original}</span><span class="kit">${e.machine}</span>`;
  b.addEventListener('click', () => { if (e !== era) enter(e, lang); });
  $('eras').append(b);
}

// ---------- render loop ----------
const pointer = new THREE.Vector2();
const touches = new Map();
let pinch = 0;
stage.addEventListener('pointermove', (e) => {
  const r = stage.getBoundingClientRect();
  pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
});
canvas.addEventListener('pointerdown', (e) => { touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  const p = touches.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (touches.size === 1) {
    $('hint').classList.add('gone');
    view.yaw = THREE.MathUtils.clamp(view.yaw - dx * 0.006, view.base.yaw - 0.9, view.base.yaw + 0.9);
    view.pitch = THREE.MathUtils.clamp(view.pitch + dy * 0.004, -0.05, 0.75);
    updateAim();
  } else if (touches.size === 2) {
    const [a, b] = [...touches.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch) setZoom(view.zoom * (pinch / d));
    pinch = d;
  }
});
const lift = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = 0; };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(view.zoom * Math.exp(e.deltaY * 0.0012)); }, { passive: false });
canvas.addEventListener('dblclick', () => setZoom(view.zoom < 0.6 ? 1 : ZOOM_MIN));
canvas.style.touchAction = 'none';
$('zoom-in').addEventListener('click', () => setZoom(view.zoom * 0.8));
$('zoom-out').addEventListener('click', () => setZoom(view.zoom / 0.8));
$('closeup').addEventListener('click', () => setZoom(view.zoom < 0.6 ? 1 : ZOOM_MIN));
$('reset-view').addEventListener('click', resetView);
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer?.setSize(w, h, false); camera.aspect = w / h;
  // narrow screens need the camera further back
  camera.fov = w / h < 1 ? 44 : 32;
  camera.updateProjectionMatrix();
  if (current) { const z = view.zoom, y = view.yaw, p = view.pitch; frame(current); view.zoom = z; view.yaw = y; view.pitch = p; updateAim(); }
}
window.addEventListener('resize', resize); resize();

let last = performance.now();
const look = new THREE.Vector3();
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (screen) {
    screen.tick(dt);
    if (screen.draw(now) && screen.texture) screen.texture.needsUpdate = true;
  }
  const sway = touches.size ? 0 : 0.1 * Math.min(1, view.zoom);
  const want = aim.pos.clone().add(new THREE.Vector3(pointer.x * sway, -pointer.y * sway * 0.5, 0));
  camera.position.lerp(want, 1 - Math.pow(0.02, dt));
  look.lerp(aim.target, 1 - Math.pow(0.01, dt));
  camera.lookAt(look);
  renderer?.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

const start = eras.find((e) => e.id === new URLSearchParams(location.search).get('year')) || eras[0];
const startLang = new URLSearchParams(location.search).get('lang') === 'naija' ? 'naija' : 'original';
look.set(0, 1, 0);
setTimeout(() => $('hint').classList.add('gone'), 7000);
enter(start, startLang);
window.elderbotsMuseum = { setZoom, resetView, enter: (id, l) => enter(eras.find((e) => e.id === id), l), get screen() { return screen; }, get bot() { return bot; } };
