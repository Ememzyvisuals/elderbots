// What each machine shows: Teletype paper, a green phosphor terminal, a blue DOS
// screen and a Windows 95 chat window. Each draws the conversation on a canvas that
// becomes the texture of the machine's screen (or paper) in the 3D scene.

const SIZES = { paper: [1024, 2048], green: [1024, 768], dos: [1024, 768], win95: [1024, 768] };

export function wrap(text, cols) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      if (!line) { line = word; }
      else if ((line + ' ' + word).length <= cols) { line += ' ' + word; }
      else { out.push(line); line = word; }
      while (line.length > cols) { out.push(line.slice(0, cols)); line = line.slice(cols); }
    }
    out.push(line);
  }
  return out;
}

function wrapPx(ctx, text, width) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width <= width || !line) line = test;
      else { out.push(line); line = word; }
    }
    out.push(line);
  }
  return out;
}

// a small, steady hash so the Teletype ink looks the same every frame
const jitter = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };

export class EraScreen {
  constructor(kind, { botName = 'BOT', cps = 0 } = {}) {
    this.kind = kind;
    this.botName = botName;
    this.cps = cps;
    const [w, h] = SIZES[kind];
    this.canvas = document.createElement('canvas');
    this.canvas.width = w; this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d');
    this.entries = [];
    this.draft = '';
    this.dirty = true;
    if (kind === 'paper') this.grain = this.makeGrain();
    // a CRT raster does not reach the edge of the glass: draw on an inner canvas and
    // place it inside a black border so nothing hides behind the bezel
    this.inset = { dos: [0.075, 0.08], win95: [0.075, 0.08] }[kind] || null;
    if (this.inset) {
      this.inner = document.createElement('canvas');
      // Windows 95 is drawn at a smaller size and scaled up, so its 1995 pixels read on the glass
      const k = kind === 'win95' ? 0.66 : 1;
      this.inner.width = Math.round(w * k); this.inner.height = Math.round(h * k);
      this.innerCtx = this.inner.getContext('2d');
    }
  }

  // print whatever is still coming out at once (used when someone types over a reply)
  finish() { for (const e of this.entries) e.shown = Infinity; this.dirty = true; }

  clear() { this.entries = []; this.draft = ''; this.dirty = true; }
  say(who, text) {
    const instant = who === 'you' || !this.cps;
    this.entries.push({ who, text: String(text ?? ''), shown: instant ? Infinity : 0 });
    this.dirty = true;
  }
  setDraft(text) { if (text !== this.draft) { this.draft = text; this.dirty = true; } }
  get busy() { const last = this.entries[this.entries.length - 1]; return !!last && last.shown < last.text.length; }

  // move the printing on; returns true while a reply is still coming out
  tick(dt) {
    const last = this.entries[this.entries.length - 1];
    if (last && last.shown < last.text.length) {
      last.shown = Math.min(last.text.length, last.shown + dt * this.cps);
      this.dirty = true;
      return true;
    }
    return false;
  }

  draw(now = performance.now()) {
    const blink = Math.floor(now / 530) % 2 === 0;
    if (!this.dirty && blink === this.lastBlink) return false;
    this.lastBlink = blink; this.dirty = false;
    if (!this.inset) { this[this.kind](blink); return true; }
    const out = { canvas: this.canvas, ctx: this.ctx };
    this.canvas = this.inner; this.ctx = this.innerCtx;
    try { this[this.kind](blink); } finally { this.canvas = out.canvas; this.ctx = out.ctx; }
    const W = out.canvas.width, H = out.canvas.height, [ix, iy] = this.inset;
    out.ctx.fillStyle = '#050505'; out.ctx.fillRect(0, 0, W, H);
    out.ctx.drawImage(this.inner, W * ix, H * iy, W * (1 - 2 * ix), H * (1 - 2 * iy));
    return true;
  }

  visible(e) { return e.shown === Infinity ? e.text : e.text.slice(0, Math.floor(e.shown)); }

  makeGrain() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); const img = g.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 236 + Math.floor(Math.random() * 14);
      img.data[i] = v; img.data[i + 1] = v - 2; img.data[i + 2] = v - 12; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  // 1966: printed in capitals on roll paper; the newest line sits at the platen (the bottom)
  paper(blink) {
    const { ctx, canvas } = this; const W = canvas.width, H = canvas.height;
    ctx.fillStyle = ctx.createPattern(this.grain, 'repeat'); ctx.fillRect(0, 0, W, H);
    const cols = 32, margin = 64, fs = 50;
    ctx.font = `${fs}px Teletype33, monospace`;
    const cw = (W - margin * 2) / cols, lh = 64;
    const lines = [];
    for (const e of this.entries) {
      const t = this.visible(e).toUpperCase();
      for (const l of wrap(t, cols)) lines.push(l);
      if (e.who === 'bot' && e.shown >= e.text.length) lines.push('');
    }
    if (!this.busy) lines.push(this.draft.toUpperCase());
    let y = H - 64; let n = 0;
    for (let i = lines.length - 1; i >= 0 && y > -lh; i--, y -= lh) {
      const line = lines[i];
      for (let k = 0; k < line.length; k++) {
        const j = jitter(n++ + i * 131);
        ctx.fillStyle = `rgba(8,8,12,${0.86 + j * 0.14})`;
        ctx.fillText(line[k], margin + k * cw, y + (j - 0.5) * 2.2);
      }
    }
    // a soft shadow where the paper meets the platen
    const g = ctx.createLinearGradient(0, H - 50, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = g; ctx.fillRect(0, H - 50, W, 50);
  }

  // 1972: green phosphor on black, scan lines and a little glow
  green(blink) {
    const { ctx, canvas } = this; const W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#020a04'; ctx.fillRect(0, 0, W, H);
    const cols = 58, rows = 20, mx = 64, my = 54;
    const lh = (H - my * 2) / rows;
    ctx.font = `${Math.round(lh * 1.08)}px VT323, monospace`;
    ctx.textBaseline = 'top';
    const lines = [];
    for (const e of this.entries) {
      const t = this.visible(e);
      const w = wrap(e.who === 'you' ? '> ' + t : t, cols);
      lines.push(...w);
      if (e.who === 'bot') lines.push('');
    }
    if (!this.busy) lines.push('> ' + this.draft + (blink ? '█' : ''));
    const view = lines.slice(-rows);
    ctx.shadowColor = 'rgba(80,255,140,0.8)'; ctx.shadowBlur = 10;
    ctx.fillStyle = '#5dff8f';
    view.forEach((l, i) => ctx.fillText(l, mx, my + i * lh));
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2);
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.7)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  // 1991: 80 by 25 text mode on a blue screen, in the IBM VGA font
  dos(blink) {
    const { ctx, canvas } = this; const W = canvas.width, H = canvas.height;
    const cols = 80, rows = 25, cw = W / cols, ch = H / rows;
    ctx.fillStyle = '#0000aa'; ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'top';
    const put = (text, col, row, color, bg) => {
      if (bg) { ctx.fillStyle = bg; ctx.fillRect(col * cw, row * ch, text.length * cw, ch); }
      ctx.fillStyle = color;
      for (let i = 0; i < text.length; i++) ctx.fillText(text[i], (col + i) * cw, row * ch + 1);
    };
    ctx.font = `${Math.round(ch * 0.98)}px "IBM VGA", monospace`;
    const title = ` ${this.botName.toUpperCase()} `;
    put(' '.repeat(cols), 0, 0, '#000', '#00aaaa');
    put(title, Math.floor((cols - title.length) / 2), 0, '#000', '#00aaaa');
    put(' '.repeat(cols), 0, rows - 1, '#000', '#aaaaaa');
    put(' Type QUIT to leave, SAY to hear a line again', 0, rows - 1, '#000', null);
    const lines = [];
    for (const e of this.entries) {
      const t = this.visible(e);
      const w = wrap(e.who === 'you' ? '>' + t : t, cols - 4);
      for (const l of w) lines.push({ t: l, c: e.who === 'you' ? '#ffff55' : '#ffffff' });
      lines.push({ t: '', c: '#fff' });
    }
    if (!this.busy) lines.push({ t: '>' + this.draft + (blink ? '_' : ''), c: '#ffff55' });
    const view = lines.slice(-(rows - 3));
    view.forEach((l, i) => put(l.t, 2, 2 + i, l.c));
  }

  // 1995: a chat window on the Windows 95 desktop
  win95(blink) {
    const { ctx, canvas } = this; const W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#008080'; ctx.fillRect(0, 0, W, H);
    const raised = (x, y, w, h, face = '#c0c0c0') => {
      ctx.fillStyle = face; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y, 2, h);
      ctx.fillStyle = '#808080'; ctx.fillRect(x, y + h - 2, w, 2); ctx.fillRect(x + w - 2, y, 2, h);
      ctx.fillStyle = '#000000'; ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x + w - 1, y, 1, h);
    };
    const sunken = (x, y, w, h) => {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#808080'; ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y, 2, h);
      ctx.fillStyle = '#000000'; ctx.fillRect(x + 2, y + 2, w - 4, 1); ctx.fillRect(x + 2, y + 2, 1, h - 4);
    };
    // window
    const wx = 70, wy = 46, ww = W - 140, wh = H - 46 - 92;
    raised(wx, wy, ww, wh);
    const tg = ctx.createLinearGradient(wx, 0, wx + ww, 0); tg.addColorStop(0, '#000080'); tg.addColorStop(1, '#1084d0');
    ctx.fillStyle = tg; ctx.fillRect(wx + 4, wy + 4, ww - 8, 34);
    ctx.font = 'bold 22px "MS Sans Serif", Tahoma, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.fillText(`${this.botName} Chat`, wx + 14, wy + 22);
    for (let i = 0; i < 3; i++) {
      const bx = wx + ww - 4 - 30 * (3 - i) - (i === 2 ? 0 : 4), by = wy + 8;
      raised(bx, by, 26, 24);
      ctx.fillStyle = '#000';
      if (i === 0) ctx.fillRect(bx + 7, by + 16, 10, 3);
      if (i === 1) { ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.strokeRect(bx + 7, by + 6, 12, 11); }
      if (i === 2) { ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bx + 8, by + 7); ctx.lineTo(bx + 18, by + 17); ctx.moveTo(bx + 18, by + 7); ctx.lineTo(bx + 8, by + 17); ctx.stroke(); }
    }
    // transcript
    const tx = wx + 16, ty = wy + 52, tw = ww - 32, th = wh - 52 - 74;
    sunken(tx, ty, tw, th);
    ctx.font = '21px "MS Sans Serif", Tahoma, sans-serif'; ctx.textBaseline = 'top';
    const lh = 27; const lines = [];
    for (const e of this.entries) {
      const who = e.who === 'you' ? 'You' : this.botName;
      wrapPx(ctx, `${who}: ${this.visible(e)}`, tw - 28).forEach((l, i) => lines.push({ l, bold: i === 0, who }));
    }
    const rows = Math.floor((th - 14) / lh);
    lines.slice(-rows).forEach((r, i) => {
      ctx.fillStyle = r.who === 'You' ? '#000080' : '#000000';
      ctx.fillText(r.l, tx + 12, ty + 9 + i * lh);
    });
    // input and Send
    const iy = wy + wh - 60;
    sunken(tx, iy, tw - 130, 42);
    ctx.fillStyle = '#000'; ctx.textBaseline = 'middle';
    let d = this.draft; while (d && ctx.measureText(d).width > tw - 160) d = d.slice(1);
    ctx.fillText(d, tx + 10, iy + 22);
    if (blink) ctx.fillRect(tx + 11 + ctx.measureText(d).width, iy + 10, 2, 24);
    raised(tx + tw - 118, iy, 118, 42);
    ctx.fillStyle = '#000'; ctx.textAlign = 'center'; ctx.fillText('Send', tx + tw - 59, iy + 22); ctx.textAlign = 'left';
    // taskbar
    raised(0, H - 46, W, 46);
    raised(6, H - 40, 110, 34);
    ctx.font = 'bold 21px "MS Sans Serif", Tahoma, sans-serif'; ctx.fillStyle = '#000'; ctx.fillText('Start', 46, H - 23);
    ctx.fillStyle = '#000080'; ctx.fillRect(16, H - 31, 8, 8); ctx.fillStyle = '#c00'; ctx.fillRect(25, H - 31, 8, 8);
    ctx.fillStyle = '#080'; ctx.fillRect(16, H - 22, 8, 8); ctx.fillStyle = '#cc0'; ctx.fillRect(25, H - 22, 8, 8);
    raised(130, H - 40, 260, 34, '#d4d0c8');
    ctx.font = '20px "MS Sans Serif", Tahoma, sans-serif'; ctx.fillStyle = '#000'; ctx.fillText(`${this.botName} Chat`, 144, H - 23);
    sunken(W - 130, H - 40, 124, 34); ctx.fillStyle = '#c0c0c0'; ctx.fillRect(W - 127, H - 37, 118, 28);
    const t = new Date(); let hh = t.getHours(); const ap = hh < 12 ? 'AM' : 'PM'; hh = hh % 12 || 12;
    ctx.fillStyle = '#000'; ctx.fillText(`${hh}:${String(t.getMinutes()).padStart(2, '0')} ${ap}`, W - 116, H - 23);
  }
}
