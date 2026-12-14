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
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#12110f');
scene.fog = new THREE.Fog('#12110f', 4, 11);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;

const camera = new THREE.PerspectiveCamera(32, 1, 0.02, 40);

const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshStandardMaterial({ color: '#1d1b18', roughness: 0.92 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

// a museum plinth for the desk machines (the Teletype stands on its own stand)
const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.74, 0.8), new THREE.MeshStandardMaterial({ color: '#bdb5a6', roughness: 0.9 }));
plinth.position.y = 0.37; plinth.castShadow = true; plinth.receiveShadow = true; scene.add(plinth);

scene.add(new THREE.HemisphereLight('#fff4e0', '#1a1712', 0.5));
const spot = new THREE.SpotLight('#fff1dc', 26, 8, Math.PI / 7, 0.55, 1.6);
spot.position.set(0.9, 3.4, 1.8); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004; spot.shadow.radius = 4;
scene.add(spot, spot.target);
const rim = new THREE.DirectionalLight('#9fb4d8', 0.6); rim.position.set(-2, 2.5, -2.5); scene.add(rim);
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

function frame(item) {
  const box = new THREE.Box3().setFromObject(item.root);
  const size = box.getSize(new THREE.Vector3());
  const target = new THREE.Vector3();
  if (item.screenMesh) new THREE.Box3().setFromObject(item.screenMesh).getCenter(target); else box.getCenter(target);
  target.y += era.view.aim * size.y;
  const dist = era.view.distance * Math.max(size.y, size.x) + 0.35;
  aim.target.copy(target);
  aim.pos.set(target.x + dist * 0.18, target.y + dist * (0.12 + era.view.lift), target.z + dist);
  spot.target.position.copy(target);
}

function botLabel() { return era.names[lang]; }

async function enter(next, nextLang = lang) {
  const changing = next !== era || !current;
  era = next; lang = nextLang;
  document.querySelectorAll('.era').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === era.id)));
  document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  $('year').textContent = era.id;
  $('who').textContent = botLabel();
  $('machine').textContent = era.machine;
  $('blurb').textContent = era.blurb;
  $('say').placeholder = `Type to ${botLabel()}`;
  $('status').textContent = 'Loading the machine';
  $('say').disabled = true;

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

  const id = era.bots[lang];
  $('character').textContent = `${botLabel()}: ${brains[id].character}.`;
  if (id.startsWith('alice')) $('status').textContent = 'Loading A.L.I.C.E., about 7 MB';
  bot = await loadBot(id);
  $('status').textContent = '';
  $('say').disabled = false;
  const hello = bot.greeting();
  if (hello) botSays(hello);
  $('say').focus({ preventScroll: true });
}

function speak(text) {
  if (!era.speaks || !text || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text.toLowerCase());
  u.rate = 0.9; u.pitch = 0.6;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}

function botSays(text) {
  screen.say('bot', text);
  speak(bot?.lastSpoken !== undefined ? (bot.lastSpoken || text) : null);
  const p = document.createElement('p'); p.textContent = `${botLabel()}: ${text}`; $('transcript').append(p);
}

$('talk').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('say').value.trim();
  if (!text || !bot) return;
  if (screen.busy) screen.finish();
  $('say').value = ''; screen.setDraft('');
  screen.say('you', text);
  const p = document.createElement('p'); p.textContent = `You: ${text}`; $('transcript').append(p);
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
  b.innerHTML = `<span class="year">${e.id}</span><span class="bot">${e.names.original} and ${e.names.naija}</span><span class="kit">${e.machine}</span>`;
  b.addEventListener('click', () => { if (e !== era) enter(e, lang); stage.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('eras').append(b);
}

// ---------- render loop ----------
const pointer = new THREE.Vector2();
stage.addEventListener('pointermove', (e) => {
  const r = stage.getBoundingClientRect();
  pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
});
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  // narrow screens need the camera further back
  camera.fov = w / h < 1 ? 44 : 32;
  camera.updateProjectionMatrix();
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
  const want = aim.pos.clone().add(new THREE.Vector3(pointer.x * 0.12, -pointer.y * 0.06, 0));
  camera.position.lerp(want, 1 - Math.pow(0.02, dt));
  look.lerp(aim.target, 1 - Math.pow(0.01, dt));
  camera.lookAt(look);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

const start = eras.find((e) => e.id === new URLSearchParams(location.search).get('year')) || eras[0];
const startLang = new URLSearchParams(location.search).get('lang') === 'naija' ? 'naija' : 'original';
look.set(0, 1, 0);
enter(start, startLang);
window.elderbotsMuseum = { enter: (id, l) => enter(eras.find((e) => e.id === id), l), get screen() { return screen; }, get bot() { return bot; } };
