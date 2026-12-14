// Elderbots NPC kit demo: a small Lagos compound where every character runs on
// an Elderbots brain. Walk up to one and type. The others chat on their own.
import * as THREE from 'three';
import { Npc, nearest } from '../../src/index.js';
import { SpeechBubble } from '../../src/three.js';

const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa9c8e8);
scene.fog = new THREE.Fog(0xa9c8e8, 30, 70);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 200);

scene.add(new THREE.HemisphereLight(0xffffff, 0x6b5a45, 1.4));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
sun.position.set(12, 20, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25 });
scene.add(sun);

// ground: red earth with a concrete yard
const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x9a5b3a, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const yard = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), new THREE.MeshStandardMaterial({ color: 0xb9b2a5, roughness: 0.9 }));
yard.rotation.x = -Math.PI / 2;
yard.position.y = 0.01;
yard.receiveShadow = true;
scene.add(yard);

// a bungalow and a fence, so the place reads as a compound
function box(w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  return m;
}
box(14, 3.2, 6, 0xe8dcc0, 0, 1.6, -11);
const roof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 2.2, 4), new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.8 }));
roof.position.set(0, 4.3, -11);
roof.rotation.y = Math.PI / 4;
roof.scale.z = 0.6;
roof.castShadow = true;
scene.add(roof);
box(1.4, 2.2, 0.1, 0x5a3a22, 0, 1.1, -7.95);
for (const x of [-4.5, 4.5]) box(1.6, 1.1, 0.1, 0x2b3d4f, x, 1.9, -7.95);
for (let x = -12; x <= 12; x += 2) box(2, 1.6, 0.25, 0xd6cfc2, x, 0.8, 9);
for (let z = -8; z <= 8; z += 2) { box(0.25, 1.6, 2, 0xd6cfc2, -12, 0.8, z); box(0.25, 1.6, 2, 0xd6cfc2, 12, 0.8, z); }
// a mango tree
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 10), new THREE.MeshStandardMaterial({ color: 0x5b3b24 }));
trunk.position.set(8, 1.5, 3);
trunk.castShadow = true;
scene.add(trunk);
const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 1), new THREE.MeshStandardMaterial({ color: 0x2f6b2a, flatShading: true }));
crown.position.set(8, 4.2, 3);
crown.castShadow = true;
scene.add(crown);
// plastic chairs and a table under the tree
box(1.6, 0.08, 1, 0xf2f2f2, 7, 0.75, 1).castShadow = true;
for (const [x, z] of [[5.8, 1], [8.2, 1]]) box(0.5, 0.5, 0.5, 0x2f6fb5, x, 0.25, z);

// a simple person: body, head, and a colour per character
function person(color, skin = 0x6b4226) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.9, 6, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
  body.position.y = 0.95;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), new THREE.MeshStandardMaterial({ color: skin, roughness: 0.6 }));
  head.position.y = 1.8;
  for (const m of [body, head]) { m.castShadow = true; g.add(m); }
  scene.add(g);
  return g;
}

const cast = [
  { id: 'elizaNaija', name: 'Mama Eliza', color: 0xc2410c, at: [-6, 0, -3] },
  { id: 'parryNaija', name: 'Pere', color: 0x1d4ed8, at: [-2, 0, 4] },
  { id: 'sbaitsoNaija', name: 'Dokita Sabi', color: 0x0f766e, at: [3, 0, -4] },
  { id: 'jabberNaija', name: 'Amebo', color: 0xa21caf, at: [6, 0, 1.8] },
  { id: 'racterNaija', name: 'Akpos', color: 0xca8a04, at: [9.2, 0, 1.8] },
];

const npcs = [];
for (const c of cast) {
  const npc = await Npc.create(c.id, { name: c.name });
  npc.body = person(c.color);
  npc.body.position.set(...c.at);
  npc.bubble = new SpeechBubble(THREE, { object: npc.body, camera, container: stage, name: c.name });
  npc.on('say', (line) => npc.bubble.say(line.text, { after: line.delay }));
  npcs.push(npc);
}
const byName = Object.fromEntries(npcs.map((n) => [n.name, n]));

// the player
const player = { pos: new THREE.Vector3(0, 0, 7), yaw: Math.PI, keys: new Set() };
addEventListener('keydown', (e) => { if (document.activeElement !== say) player.keys.add(e.key.toLowerCase()); });
addEventListener('keyup', (e) => player.keys.delete(e.key.toLowerCase()));

const say = document.getElementById('say');
const who = document.getElementById('who');
let talkingTo = null;

document.getElementById('hud').onsubmit = (e) => {
  e.preventDefault();
  const text = say.value.trim();
  if (!text || !talkingTo) return;
  say.value = '';
  talkingTo.hear(text, 'You');
};
say.addEventListener('keydown', (e) => { if (e.key === 'Escape') say.blur(); });

// background chatter: Amebo and Akpos gist under the mango tree
// (converse() in the kit does the same in one go, for logs and tests)
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function gist() {
  const a = byName.Amebo;
  const b = byName.Akpos;
  for (;;) {
    let line = a.line('You don hear the latest gist?', b.name);
    let [speaker, listener] = [b, a];
    for (let turn = 0; turn < 5; turn++) {
      await wait(line.delay + 3000);
      line = speaker.hear(line.text, listener.name);
      [speaker, listener] = [listener, speaker];
    }
    await wait(line.delay + 8000);
  }
}
gist();

let last = performance.now();
function frame() {
  const now = performance.now();
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const k = player.keys;
  const turn = (k.has('a') ? 1 : 0) - (k.has('d') ? 1 : 0);
  const walk = (k.has('w') ? 1 : 0) - (k.has('s') ? 1 : 0);
  player.yaw += turn * dt * 2;
  player.pos.x += Math.sin(player.yaw) * walk * dt * 4;
  player.pos.z += Math.cos(player.yaw) * walk * dt * 4;
  camera.position.set(player.pos.x - Math.sin(player.yaw) * 3, 2.6, player.pos.z - Math.cos(player.yaw) * 3);
  camera.lookAt(player.pos.x + Math.sin(player.yaw) * 4, 1.4, player.pos.z + Math.cos(player.yaw) * 4);

  const near = nearest(player.pos, npcs, 3.2, (n) => n.body.position);
  if (near !== talkingTo) {
    talkingTo = near;
    say.disabled = !near;
    say.placeholder = near ? `Talk to ${near.name}` : 'Walk up to someone to talk';
    who.textContent = near ? `Talking to ${near.name}` : 'Nobody nearby';
    if (near && !near.greeted) { near.greeted = true; near.greet('You'); }
  }
  for (const n of npcs) {
    n.body.lookAt(n === talkingTo ? player.pos.x : n.body.position.x, 0, n === talkingTo ? player.pos.z : n.body.position.z + 1);
    n.bubble.update();
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
window.elderbotsDemo = { player, npcs, byName };
