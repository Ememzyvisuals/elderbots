// three.js helpers for Elderbots NPCs. Pass your own THREE, so this file does
// not depend on a particular three.js version or bundler.
//
//   import * as THREE from 'three';
//   import { Npc } from '@elderbots/npc-kit';
//   import { SpeechBubble } from '@elderbots/npc-kit/three';
//   const bubble = new SpeechBubble(THREE, { object: npcMesh, camera, container: document.body });
//   npc.on('say', (line) => bubble.say(line.text, { after: line.delay }));
//   // in your render loop: bubble.update();

const STYLE = `
.elderbots-bubble { position: absolute; left: 0; top: 0; max-width: 280px; padding: 10px 14px; border-radius: 12px;
  background: rgba(255,255,255,0.96); color: #151515; font: 15px/1.4 system-ui, sans-serif; pointer-events: none;
  transform: translate(-50%, -100%); box-shadow: 0 4px 16px rgba(0,0,0,0.25); white-space: pre-wrap; transition: opacity .2s; }
.elderbots-bubble::after { content: ''; position: absolute; left: 50%; bottom: -8px; margin-left: -8px;
  border: 8px solid transparent; border-bottom: 0; border-top-color: rgba(255,255,255,0.96); }
.elderbots-bubble .who { display: block; font-size: 12px; font-weight: 600; color: #6b4b00; margin-bottom: 2px; }
.elderbots-bubble.typing .text { letter-spacing: 3px; }
`;

let styled = false;
function addStyle() {
  if (styled || typeof document === 'undefined') return;
  const el = document.createElement('style');
  el.textContent = STYLE;
  document.head.appendChild(el);
  styled = true;
}

export class SpeechBubble {
  // object: the Object3D to follow; camera; container: an element positioned
  // over the canvas (position: relative or absolute); height: world units above
  // the object's origin; name: shown above the text.
  constructor(THREE, { object, camera, container, height = 2.2, name = '' }) {
    addStyle();
    this.THREE = THREE;
    this.object = object;
    this.camera = camera;
    this.container = container;
    this.height = height;
    this.v = new THREE.Vector3();
    this.el = document.createElement('div');
    this.el.className = 'elderbots-bubble';
    this.el.style.opacity = '0';
    this.who = document.createElement('span');
    this.who.className = 'who';
    this.who.textContent = name;
    this.text = document.createElement('span');
    this.text.className = 'text';
    this.el.append(this.who, this.text);
    container.appendChild(this.el);
    this.timers = [];
  }

  // Show "..." for `after` ms, then the text for `seconds` (0 keeps it up).
  say(text, { after = 0, seconds = 6 } = {}) {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    const show = (t, typing) => {
      this.text.textContent = t;
      this.el.classList.toggle('typing', typing);
      this.el.style.opacity = '1';
    };
    if (after > 0) {
      show('...', true);
      this.timers.push(setTimeout(() => show(text, false), after));
    } else show(text, false);
    if (seconds > 0) this.timers.push(setTimeout(() => this.hide(), after + seconds * 1000));
  }

  hide() {
    this.el.style.opacity = '0';
  }

  // Call every frame, after the camera moves.
  update() {
    const v = this.v;
    this.object.getWorldPosition(v);
    v.y += this.height;
    v.project(this.camera);
    const behind = v.z > 1;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.el.style.display = behind ? 'none' : '';
    this.el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -100%)`;
  }

  dispose() {
    this.timers.forEach(clearTimeout);
    this.el.remove();
  }
}
