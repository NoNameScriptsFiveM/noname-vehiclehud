// NoName Vehicle HUD 3.0
'use strict';
const $ = id => document.getElementById(id);
const hud = $('hud'), body = $('body'), studioEl = $('studio'), compassEl = $('compass');
const RES = typeof GetParentResourceName === 'function' ? GetParentResourceName() : null;
const post = (name, data = {}) => RES ? fetch(`https://${RES}/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).catch(() => {}) : Promise.resolve();

/* ================= settings ================= */
const STYLES = { flux: 'panel', phantom: 'panel', holo: 'panel', carbon: 'panel', apex: 'apex', glass: 'capsule', orbit: 'orbit', chrono: 'chrono', halo: 'halo', aero: 'aero', horizon: 'horizon' };
const HOME = { panel: [.985, .965], apex: [.985, .965], capsule: [.985, .965], orbit: [.985, .96], chrono: [.985, .96], halo: [1, 1], aero: [.97, .9], horizon: [.5, .985] };
const SWATCHES = ['#65a1ff', '#7c5cff', '#29d3ff', '#38f2a6', '#c6ff3d', '#ffc83d', '#ff7a2f', '#ff3b5c', '#ff4fd8', '#ffffff'];
let S = { style: 'flux', accent: '#65a1ff', scale: 1, opacity: 1, ax: .985, ay: .965, units: 'kmh', lang: '', compass: true, street: true, clock: true, streaks: true, shift: true, sound: true, enabled: true };
let DEF = { ...S }, serverLocale = 'en', keys = { belt: 'B', cruise: 'J' };
let warningSpeed = 15, beltSoundAllowed = true, beltEnabled = true, cruiseEnabled = true;
const L = () => I18N[S.lang] || I18N[serverLocale] || I18N.en;

/* ================= state ================= */
let data = null, visible = false, studio = false, demo = false, alertOn = false;
const sm = { speed: 0, rpm: 0, fuel: 0, eng: 100, head: 0 };
let shownSpeed = -1, lastText = 0, layout = null, builtKey = '';

/* ================= helpers ================= */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const conv = ms => S.units === 'mph' ? ms * 2.236936 : ms * 3.6;
const pol = (cx, cy, r, a) => { const t = (a - 90) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; };
const arc = (cx, cy, r, a0, a1) => {
  const [x0, y0] = pol(cx, cy, r, a0), [x1, y1] = pol(cx, cy, r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${x1.toFixed(2)} ${y1.toFixed(2)}`;
};
const setDash = (el, v) => { if (!el) return; el.style.strokeDasharray = `${clamp(v).toFixed(4)} 1`; el.style.opacity = v < .004 ? 0 : 1; };
function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [h, s * 100, l * 100];
}
function hslToHex(h, s, l) {
  s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0');
  return '#' + f(0) + f(8) + f(4);
}
let accent2 = '#9fb4ff';
function applyAccent() {
  const [h, s, l] = hexToHsl(S.accent);
  accent2 = s < 10 ? '#9fb4ff' : hslToHex((h + 320) % 360, Math.max(70, s), clamp(l, 52, 66));
  const r = document.documentElement.style;
  r.setProperty('--accent', S.accent); r.setProperty('--accent2', accent2);
}

/* ================= icons ================= */
const ICON = {
  fuel: '<svg viewBox="0 0 24 24"><path d="M5 21V4.5A1.5 1.5 0 0 1 6.5 3h7A1.5 1.5 0 0 1 15 4.5V21M3 21h14M7.5 6.5h5v4h-5zM15 10h1.5a2 2 0 0 1 2 2v4.5a1.5 1.5 0 0 0 3 0V9l-3-3"/></svg>',
  engine: '<svg viewBox="0 0 24 24"><path d="M4 10h2V8h4V6h4v2h3l2 3h2v6h-2l-2 2H8l-2-3H4zM2 11v5M10 6V4h4"/></svg>',
  lights: '<svg viewBox="0 0 24 24"><path d="M14 5c4 0 7 3 7 7s-3 7-7 7c-1.5 0-2-1-2-2V7c0-1 .5-2 2-2zM9 8H3m6 4H3m6 4H3"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  cruise: '<svg viewBox="0 0 24 24"><path d="M4.5 17a8.5 8.5 0 1 1 15 0"/><path d="M12 13l4.5-4.5"/><circle cx="12" cy="13" r="1.4"/></svg>',
  belt: '<svg viewBox="0 0 24 24"><circle cx="12" cy="4.2" r="2.2"/><path d="M8.5 21v-7.5a3.5 3.5 0 0 1 7 0V21M7 9.5l10 9"/></svg>'
};
const chipsHTML = () => `<div class="chips">
  <div class="chip c-lights">${ICON.lights}</div>
  <div class="chip c-lock">${ICON.lock}</div>
  <div class="chip c-cruise">${ICON.cruise}<span class="c-cruise-v"></span></div>
  <div class="chip c-belt">${ICON.belt}</div></div>`;
const meterHTML = k => `<div class="meter m-${k}">${ICON[k]}<div class="tube"><i class="b-${k}bar"></i></div><span class="b-${k}">--</span></div>`;
const digitsHTML = cls => `<div class="digits b-speed ${cls || ''}"><span></span><span></span><span></span></div>`;

/* ================= layouts ================= */
const LAYOUTS = {
  /* ---------- panel: flux / phantom / holo / carbon ---------- */
  panel: {
    html: () => `<div class="frame">
      <div class="aura"></div><canvas class="streaks"></canvas><div class="scan"></div>
      <div class="row-top"><div class="brand">NONAME<b></b><span class="b-style"></span></div><div class="ctag">${ICON.cruise}<span data-i="limiter"></span><b class="c-cruise-v"></b></div><div class="shift"></div></div>
      <div class="row-main">${digitsHTML()}<div class="side"><div class="unit b-unit"></div><div class="gearbox"><b class="b-gear"></b></div></div></div>
      <svg class="rpm" viewBox="0 0 330 46" preserveAspectRatio="none">
        <defs><linearGradient id="gPanel" gradientUnits="userSpaceOnUse" x1="8" y1="0" x2="322" y2="0">
          <stop offset="0" class="g0"/><stop offset=".62" class="g1"/><stop offset=".86" class="g2"/><stop offset="1" class="g3"/></linearGradient>
          <filter id="fPanel" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="3"/></filter></defs>
        <g class="ticks"></g>
        <path class="trk" d="M8 38 Q165 2 322 38"/>
        <path class="glw" pathLength="1" d="M8 38 Q165 2 322 38" filter="url(#fPanel)" stroke="url(#gPanel)"/>
        <path class="fil" pathLength="1" d="M8 38 Q165 2 322 38" stroke="url(#gPanel)"/>
        <circle class="comet" r="3.6"/>
      </svg>
      <div class="row-bottom">${meterHTML('fuel')}${meterHTML('engine')}${chipsHTML()}</div></div>`,
    init(root) {
      const trk = root.querySelector('.trk'), len = trk.getTotalLength(), g = root.querySelector('.ticks');
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, p = trk.getPointAtLength(len * t), a = trk.getPointAtLength(Math.max(0, len * t - .5)), b = trk.getPointAtLength(Math.min(len, len * t + .5));
        const dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1, nx = dy / m, ny = -dx / m, maj = i % 4 === 0, ln = maj ? 7 : 4;
        g.insertAdjacentHTML('beforeend', `<line x1="${p.x + nx * 6}" y1="${p.y + ny * 6}" x2="${p.x + nx * (6 + ln)}" y2="${p.y + ny * (6 + ln)}" class="${maj ? 'maj ' : ''}${t >= .86 ? 'red' : ''}"/>`);
      }
      const sh = root.querySelector('.shift');
      for (let i = 0; i < 10; i++) sh.insertAdjacentHTML('beforeend', `<i class="${i < 3 ? 'c0' : i < 7 ? 'c1' : 'c2'}"></i>`);
      this.r = { trk, len, fil: root.querySelector('.fil'), glw: root.querySelector('.glw'), comet: root.querySelector('.comet'), leds: [...sh.children], sh, frame: root.querySelector('.frame'), cv: root.querySelector('.streaks'), spin: 0 };
    },
    frame(dt) {
      const r = this.r, rpm = sm.rpm;
      setDash(r.fil, rpm); setDash(r.glw, rpm);
      const p = r.trk.getPointAtLength(r.len * Math.max(.002, rpm)); r.comet.setAttribute('cx', p.x); r.comet.setAttribute('cy', p.y);
      r.leds.forEach((l, i) => l.classList.toggle('on', rpm >= .6 + i * .036));
      r.sh.classList.toggle('limit', rpm >= .975);
      r.spin = (r.spin + dt * (alertOn ? 420 : 22 + rpm * 240)) % 360;
      r.frame.style.setProperty('--spin', r.spin.toFixed(1) + 'deg');
      streaks(r.cv, dt);
    }
  },

  /* ---------- orbit: round gauge ---------- */
  orbit: {
    html: () => `<div class="orbit">
      <div class="o-disc"></div><canvas class="streaks"></canvas>
      <svg class="o-svg" viewBox="0 0 260 260">
        <defs><linearGradient id="gOrbit" x1="0" y1="1" x2="1" y2="0"><stop offset="0" class="g0"/><stop offset=".6" class="g1"/><stop offset=".85" class="g2"/><stop offset="1" class="g3"/></linearGradient>
          <filter id="fOrbit" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter></defs>
        <g class="ticks"></g>
        <path class="trk" d="${arc(130, 130, 104, -135, 135)}"/>
        <path class="glw" pathLength="1" d="${arc(130, 130, 104, -135, 135)}" stroke="url(#gOrbit)" filter="url(#fOrbit)"/>
        <path class="fil" pathLength="1" d="${arc(130, 130, 104, -135, 135)}" stroke="url(#gOrbit)"/>
        <path class="strk" d="${arc(130, 130, 88, -128, -56)}"/><path class="sfil f-fuel" pathLength="1" d="${arc(130, 130, 88, -128, -56)}"/>
        <path class="strk" d="${arc(130, 130, 88, 128, 56)}"/><path class="sfil f-eng" pathLength="1" d="${arc(130, 130, 88, 128, 56)}"/>
        <circle class="comet" r="5"/>
      </svg>
      <div class="o-ico o-fuel">${ICON.fuel}</div><div class="o-ico o-eng">${ICON.engine}</div>
      <div class="o-center"><div class="o-gear"><b class="b-gear"></b></div>${digitsHTML()}<div class="unit b-unit"></div></div>
      ${chipsHTML()}</div>`,
    init(root) {
      const g = root.querySelector('.ticks');
      for (let i = 0; i <= 40; i++) {
        const a = -135 + 270 * i / 40, maj = i % 5 === 0, [x1, y1] = pol(130, 130, 117, a), [x2, y2] = pol(130, 130, maj ? 125 : 121, a);
        g.insertAdjacentHTML('beforeend', `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${maj ? 'maj ' : ''}${i / 40 >= .86 ? 'red' : ''}"/>`);
      }
      const trk = root.querySelector('.trk');
      this.r = { trk, len: trk.getTotalLength(), fil: root.querySelector('.fil'), glw: root.querySelector('.glw'), comet: root.querySelector('.comet'),
        fuel: root.querySelector('.f-fuel'), eng: root.querySelector('.f-eng'), cv: root.querySelector('.streaks') };
    },
    frame(dt) {
      const r = this.r;
      setDash(r.fil, sm.rpm); setDash(r.glw, sm.rpm); setDash(r.fuel, sm.fuel / 100); setDash(r.eng, sm.eng / 100);
      const p = r.trk.getPointAtLength(r.len * Math.max(.002, sm.rpm)); r.comet.setAttribute('cx', p.x); r.comet.setAttribute('cy', p.y);
      streaks(r.cv, dt);
    }
  },

  /* ---------- horizon: cinematic bottom centre ---------- */
  horizon: {
    html: () => `<div class="hz">
      <canvas class="streaks"></canvas>
      <div class="hz-side hz-l"><small data-i="gear"></small><b class="b-gear"></b></div>
      <div class="hz-mid">${digitsHTML()}<div class="unit b-unit"></div></div>
      <div class="hz-side hz-r">${meterHTML('fuel')}${meterHTML('engine')}</div>
      <div class="hz-line"><div class="hz-half l"><i></i></div><b class="hz-dot"></b><div class="hz-half r"><i></i></div></div>
      ${chipsHTML()}</div>`,
    init(root) { this.r = { l: root.querySelector('.hz-half.l i'), rr: root.querySelector('.hz-half.r i'), cv: root.querySelector('.streaks') }; },
    frame(dt) {
      const w = (sm.rpm * 100).toFixed(2) + '%';
      this.r.l.style.width = w; this.r.rr.style.width = w;
      hud.classList.toggle('red', sm.rpm >= .86);
      streaks(this.r.cv, dt);
    }
  },

  /* ---------- chrono: luxury needle dial ---------- */
  chrono: {
    html: () => {
      const max = S.units === 'mph' ? 160 : 260, step = 20, minor = S.units === 'mph' ? 5 : 10;
      let ticks = '', nums = '';
      for (let v = 0; v <= max; v += minor) {
        const a = -135 + 270 * v / max, maj = v % step === 0, [x1, y1] = pol(130, 130, maj ? 103 : 107, a), [x2, y2] = pol(130, 130, 114, a);
        ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${maj ? 'maj' : ''}"/>`;
        if (maj) { const [tx, ty] = pol(130, 130, 89, a); nums += `<text x="${tx}" y="${ty}">${v}</text>`; }
      }
      return `<div class="chrono" data-max="${max}">
        <div class="c-face"></div>
        <svg class="c-svg" viewBox="0 0 260 260">
          <defs><linearGradient id="gBezel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity=".06"/><stop offset=".7" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity=".03"/></linearGradient>
            <filter id="fNeedle" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>
          <circle cx="130" cy="130" r="124" class="bezel" stroke="url(#gBezel)"/>
          <path class="rtrk" d="${arc(130, 130, 120, -135, 135)}"/><path class="rfil" pathLength="1" d="${arc(130, 130, 120, -135, 135)}"/>
          <g class="ticks">${ticks}</g><g class="nums">${nums}</g>
          
          <g class="needle"><path d="M127.6 136 L129.2 34 L130 30 L130.8 34 L132.4 136 Z" class="nd-glow" filter="url(#fNeedle)"/><path d="M127.6 136 L129.2 34 L130 30 L130.8 34 L132.4 136 Z" class="nd"/><path d="M128.4 136 L131.6 136 L131 152 L129 152Z" class="nd-tail"/></g>
          <circle cx="130" cy="130" r="9" class="hub"/><circle cx="130" cy="130" r="3" class="hub-dot"/>
        </svg>
        
        <div class="c-gear"><b class="b-gear"></b></div>
        <div class="c-read">${digitsHTML('small')}<div class="unit b-unit"></div>${meterHTML('fuel')}</div>
        ${chipsHTML()}</div>`;
    },
    init(root) { this.r = { needle: root.querySelector('.needle'), rfil: root.querySelector('.rfil'), max: +root.querySelector('.chrono').dataset.max }; },
    frame() {
      const r = this.r, a = -135 + 270 * clamp(conv(sm.speed) / r.max);
      r.needle.setAttribute('transform', `rotate(${a.toFixed(2)} 130 130)`);
      setDash(r.rfil, sm.rpm);
    }
  },

  /* ---------- apex: race-car shift ramp ---------- */
  apex: {
    html: () => `<div class="apex">
      <canvas class="streaks"></canvas>
      <div class="ap-bars"></div>
      <div class="ap-main">${digitsHTML()}<div class="ap-side"><div class="ctag">${ICON.cruise}<b class="c-cruise-v"></b></div><div class="unit b-unit"></div><div class="ap-gear"><small data-i="gear"></small><b class="b-gear"></b></div></div></div>
      <div class="ap-bot">${meterHTML('fuel')}${meterHTML('engine')}${chipsHTML()}</div></div>`,
    init(root) {
      const bars = root.querySelector('.ap-bars'), N = 30;
      for (let i = 0; i < N; i++) bars.insertAdjacentHTML('beforeend', `<i class="${i < 14 ? 'c0' : i < 24 ? 'c1' : 'c2'}" style="height:${(7 + i * 27 / (N - 1)).toFixed(1)}px"></i>`);
      this.r = { bars, list: [...bars.children], n: -1, cv: root.querySelector('.streaks') };
    },
    frame(dt) {
      const r = this.r, n = Math.round(sm.rpm * r.list.length);
      if (n !== r.n) { r.n = n; r.list.forEach((b, i) => b.classList.toggle('on', i < n)); }
      r.bars.classList.toggle('limit', sm.rpm >= .975 && S.shift);
      streaks(r.cv, dt);
    }
  },

  /* ---------- capsule (glass): liquid glass pill ---------- */
  capsule: {
    html: () => `<div class="cap">
      <div class="cap-pill">
        <div class="cap-ring"><svg viewBox="0 0 80 80">
          <defs><linearGradient id="gCap" x1="0" y1="1" x2="1" y2="0"><stop offset="0" class="g0"/><stop offset=".65" class="g1"/><stop offset="1" class="g3"/></linearGradient></defs>
          <path class="cr-trk" d="${arc(40, 40, 33, -140, 140)}"/><path class="cr-fil" pathLength="1" d="${arc(40, 40, 33, -140, 140)}" stroke="url(#gCap)"/></svg>
          <b class="b-gear"></b></div>
        <div class="cap-speed">${digitsHTML()}<div class="unit b-unit"></div></div>
        <div class="cap-meters">${meterHTML('fuel')}${meterHTML('engine')}</div>
      </div>${chipsHTML()}</div>`,
    init(root) { this.r = { fil: root.querySelector('.cr-fil') }; },
    frame() { setDash(this.r.fil, sm.rpm); }
  },

  /* ---------- halo: quarter ring hugging the screen corner ---------- */
  halo: {
    html: () => {
      let ticks = '';
      for (let i = 0; i <= 36; i++) {
        const a = -90 + 90 * i / 36, maj = i % 4 === 0, [x1, y1] = pol(320, 320, 289, a), [x2, y2] = pol(320, 320, maj ? 299 : 294, a);
        ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="${maj ? 'maj ' : ''}${i / 36 >= .86 ? 'red' : ''}"/>`;
      }
      const [fx, fy] = pol(320, 320, 226, -66), [ex, ey] = pol(320, 320, 226, -24);
      return `<div class="halo">
        <svg class="h-svg" viewBox="0 0 320 320">
          <defs><linearGradient id="gHalo" gradientUnits="userSpaceOnUse" x1="50" y1="320" x2="320" y2="50"><stop offset="0" class="g0"/><stop offset=".6" class="g1"/><stop offset=".85" class="g2"/><stop offset="1" class="g3"/></linearGradient>
            <filter id="fHalo" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs>
          <g class="ticks">${ticks}</g>
          <path class="h-spd-trk" d="${arc(320, 320, 280, -90, 0)}"/><path class="h-spd" pathLength="1" d="${arc(320, 320, 280, -90, 0)}"/>
          <path class="trk" d="${arc(320, 320, 264, -90, 0)}"/>
          <path class="glw" pathLength="1" d="${arc(320, 320, 264, -90, 0)}" stroke="url(#gHalo)" filter="url(#fHalo)"/>
          <path class="fil" pathLength="1" d="${arc(320, 320, 264, -90, 0)}" stroke="url(#gHalo)"/>
          <path class="strk" d="${arc(320, 320, 244, -84, -48)}"/><path class="sfil f-fuel" pathLength="1" d="${arc(320, 320, 244, -84, -48)}"/>
          <path class="strk" d="${arc(320, 320, 244, -42, -6)}"/><path class="sfil f-eng" pathLength="1" d="${arc(320, 320, 244, -42, -6)}"/>
          <circle class="comet" r="5"/>
        </svg>
        <div class="o-ico h-fuel" style="left:${fx - 8}px;top:${fy}px">${ICON.fuel}</div>
        <div class="o-ico h-eng" style="left:${ex - 8}px;top:${ey}px">${ICON.engine}</div>
        <div class="h-gear"><small data-i="gear"></small><b class="b-gear"></b></div>
        <div class="h-read">${digitsHTML()}<div class="unit b-unit"></div></div>
        ${chipsHTML()}</div>`;
    },
    init(root) {
      const trk = root.querySelector('.trk');
      this.r = { trk, len: trk.getTotalLength(), fil: root.querySelector('.fil'), glw: root.querySelector('.glw'), comet: root.querySelector('.comet'),
        spd: root.querySelector('.h-spd'), fuel: root.querySelector('.f-fuel'), eng: root.querySelector('.f-eng'), max: S.units === 'mph' ? 160 : 260 };
    },
    frame() {
      const r = this.r;
      setDash(r.fil, sm.rpm); setDash(r.glw, sm.rpm); setDash(r.fuel, sm.fuel / 100); setDash(r.eng, sm.eng / 100);
      setDash(r.spd, conv(sm.speed) / r.max);
      const p = r.trk.getPointAtLength(r.len * Math.max(.002, sm.rpm)); r.comet.setAttribute('cx', p.x); r.comet.setAttribute('cy', p.y);
    }
  },

  /* ---------- aero: fighter-jet speed tape ---------- */
  aero: {
    PPU: 2.6,
    html() {
      const max = S.units === 'mph' ? 250 : 400, P = this.PPU;
      let s = '';
      for (let v = 0; v <= max; v += 5) {
        const y = (max - v) * P;
        s += `<i class="${v % 10 === 0 ? 'big' : ''}" style="top:${y}px"></i>`;
        if (v % 20 === 0) s += `<b style="top:${y}px">${v}</b>`;
      }
      let lad = '';
      for (let i = 19; i >= 0; i--) lad += `<i class="${i >= 16 ? 'red' : ''}"></i>`;
      return `<div class="aero" data-max="${max}">
        <span class="br tl"></span><span class="br tr"></span><span class="br bl"></span><span class="br brr"></span>
        <div class="ae-tape"><div class="ae-strip">${s}</div></div>
        <div class="ae-box"><svg viewBox="0 0 104 44"><path d="M1 1H86L103 22L86 43H1Z"/></svg>${digitsHTML()}</div>
        <div class="ae-unit unit b-unit"></div>
        <div class="ae-ladder">${lad}</div><div class="ae-rpm"><small>RPM</small><span class="ae-rpmv">0</span></div>
        <div class="ae-data">
          <div class="ae-row ae-g"><small data-i="gear"></small><b class="b-gear"></b></div>
          <div class="ae-row m-fuel"><small data-i="fuel"></small><span><span class="b-fuel">--</span>%</span></div>
          <div class="ae-row m-engine"><small data-i="engine"></small><span><span class="b-engine">--</span>%</span></div>
          <div class="ae-row ae-lim"><small data-i="limiter"></small><span class="c-cruise-v"></span></div>
        </div>
        ${chipsHTML()}</div>`;
    },
    init(root) {
      const lad = root.querySelector('.ae-ladder');
      this.r = { strip: root.querySelector('.ae-strip'), max: +root.querySelector('.aero').dataset.max, list: [...lad.children].reverse(), n: -1, rv: root.querySelector('.ae-rpmv'), rt: 0 };
    },
    frame(dt) {
      const r = this.r, v = clamp(conv(sm.speed), 0, r.max);
      r.strip.style.transform = `translateY(${(100 - (r.max - v) * this.PPU).toFixed(1)}px)`;
      const n = Math.round(sm.rpm * 20);
      if (n !== r.n) { r.n = n; r.list.forEach((b, i) => b.classList.toggle('on', i < n)); r.rv.textContent = n * 5 + '%'; }
    }
  }
};

/* ================= speed lines ================= */
const parts = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), l: .3 + Math.random() * .7, s: .5 + Math.random() }));
function streaks(cv, dt) {
  if (!cv) return;
  const ctx = cv.getContext('2d'), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  ctx.clearRect(0, 0, w, h);
  const k = clamp(sm.speed * 3.6 / 220);
  if (!S.streaks || k < .02) return;
  ctx.lineCap = 'round';
  for (const p of parts) {
    p.x -= dt * p.s * (.25 + k * 2.6);
    if (p.x < -p.l * .5) { p.x = 1 + Math.random() * .3; p.y = Math.random(); }
    const x = p.x * w, y = 14 + p.y * (h - 28), len = p.l * (20 + k * 120), g = ctx.createLinearGradient(x, y, x + len, y);
    g.addColorStop(0, accent2); g.addColorStop(1, 'transparent');
    ctx.globalAlpha = .1 + k * .4 * p.l; ctx.strokeStyle = g; ctx.lineWidth = .8 + p.l * 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/* ================= compass ================= */
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], PPD = 2.4;
(function buildStrip() {
  let h = '';
  for (let d = -180; d <= 540; d += 5) {
    const n = ((d % 360) + 360) % 360, x = (d + 180) * PPD;
    if (n % 45 === 0) h += `<b class="${n % 90 === 0 ? 'card' : ''}${n === 0 ? ' n' : ''}" style="left:${x}px">${DIRS[n / 45]}</b>`;
    else if (n % 15 === 0) h += `<em style="left:${x}px">${n}</em>`;
    h += `<i class="${n % 15 === 0 ? 'big' : ''}" style="left:${x}px"></i>`;
  }
  compassEl.querySelector('.strip').innerHTML = h;
})();
let headTarget = 0, lastDir = '', lastDeg = -1;
const cStrip = compassEl.querySelector('.strip'), cTape = compassEl.querySelector('.tape'), cDir = compassEl.querySelector('.dir'), cDeg = compassEl.querySelector('.deg');
function compassFrame(dt) {
  if (!S.compass) return;
  const diff = ((headTarget - sm.head + 540) % 360) - 180;
  sm.head = (sm.head + diff * (1 - Math.exp(-dt / .08)) + 360) % 360;
  const w = cTape.clientWidth || 520;
  cStrip.style.transform = `translateX(${(w / 2 - (sm.head + 180) * PPD).toFixed(1)}px)`;
  const dir = DIRS[Math.round(sm.head / 45) % 8], deg = Math.round(sm.head) % 360;
  if (dir !== lastDir) { lastDir = dir; cDir.textContent = dir; }
  const t = performance.now();
  if (deg !== lastDeg && t - lastDegT > 100) { lastDeg = deg; lastDegT = t; cDeg.textContent = deg + '°'; }
}
let lastDegT = 0;
function setWhere(d) {
  if (d.street === undefined) return;
  compassEl.querySelector('.street').textContent = d.cross ? `${d.street} · ${d.cross}` : d.street;
  compassEl.querySelector('.zone').textContent = d.zone || '';
  compassEl.querySelector('.clock').textContent = d.time || '';
}

/* ================= main animation loop ================= */
let last = performance.now();
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (data && (visible || studio)) {
    const engineOn = data.engine;
    sm.speed += (data.speed - sm.speed) * (1 - Math.exp(-dt / .12));
    sm.rpm += ((engineOn ? clamp(data.rpm) : 0) - sm.rpm) * (1 - Math.exp(-dt / .07));
    sm.fuel += (clamp(+data.fuel || 0, 0, 100) - sm.fuel) * (1 - Math.exp(-dt / .4));
    sm.eng += (clamp((+data.engineHealth || 0) / 10, 0, 100) - sm.eng) * (1 - Math.exp(-dt / .4));
    // readable speed: refreshed ~8 times per second, with a small dead band so it never flickers between two values
    const v = conv(sm.speed), rounded = Math.round(v);
    if (shownSpeed < 0 || (rounded !== shownSpeed && Math.abs(v - shownSpeed) > .6 && now - lastText > 120)) {
      shownSpeed = rounded; lastText = now; paintSpeed(rounded);
    }
    if (layout) layout.frame(dt);
    compassFrame(dt);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function paintSpeed(n) {
  const str = String(clamp(n, 0, 999)).padStart(3, '0');
  body.querySelectorAll('.b-speed').forEach(el => {
    let lead = true;
    [...el.children].forEach((s, i) => {
      const d = str[i]; if (d !== '0' || i === 2) lead = false;
      if (s.textContent !== d) s.textContent = d;
      s.classList.toggle('lead', lead);
    });
  });
}

/* ================= data rendering (on each update) ================= */
const q = sel => body.querySelectorAll(sel);
const setText = (sel, t) => q(sel).forEach(e => { if (e.textContent !== t) e.textContent = t; });
let lastGear = '';
function render(d) {
  if (!data) { sm.speed = d.speed; sm.rpm = d.engine ? clamp(d.rpm) : 0; sm.fuel = clamp(+d.fuel || 0, 0, 100); sm.eng = clamp((+d.engineHealth || 0) / 10, 0, 100); if (typeof d.heading === 'number') sm.head = d.heading; shownSpeed = -1; }
  data = d;
  if (d.gear !== lastGear) {
    lastGear = d.gear;
    q('.b-gear').forEach(e => { e.textContent = d.gear; e.className = 'b-gear ' + (d.gear === 'R' ? 'r' : d.gear === 'N' ? 'n' : ''); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); });
  }
  const fuel = clamp(+d.fuel || 0, 0, 100), eng = clamp((+d.engineHealth || 0) / 10, 0, 100);
  setText('.b-fuel', String(Math.round(fuel))); q('.b-fuelbar').forEach(e => e.style.width = fuel + '%');
  setText('.b-engine', String(Math.round(eng))); q('.b-enginebar').forEach(e => e.style.width = eng + '%');
  hud.classList.toggle('fuel-low', fuel < 15);
  hud.classList.toggle('eng-low', eng < 30);
  hud.classList.toggle('engine-off', !d.engine);
  q('.c-lights').forEach(e => { e.classList.toggle('on', d.lights === 1); e.classList.toggle('high', d.lights === 2); });
  q('.c-lock').forEach(e => e.classList.toggle('on', !!d.locked));
  renderCruise(d.cruise);
  setWhere(d);
  if (typeof d.heading === 'number') headTarget = d.heading;
  renderBelt();
}
function renderCruise(c) {
  const on = !!c && cruiseEnabled;
  hud.classList.toggle('cruise', on);
  q('.c-cruise').forEach(e => e.classList.toggle('on', on));
  setText('.c-cruise-v', on ? String(Math.round(conv(c))) : '');
  q('.c-cruise').forEach(e => e.classList.toggle('na', !cruiseEnabled));
}

/* ================= seatbelt + sounds ================= */
const beep = new Audio('belt.wav'); beep.volume = .25;
let lastBeep = 0, actx = null;
function click(up) {
  try {
    actx = actx || new AudioContext();
    const t = actx.currentTime;
    [0, .055].forEach((d, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(up ? (i ? 2100 : 1500) : (i ? 900 : 1300), t + d);
      g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.18, t + d + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d + .05);
      o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + .06);
    });
  } catch (e) {}
}
function renderBelt() {
  if (!data) return;
  const warn = visible && !demo && data.hasBelt && !data.belt && data.speed * 3.6 >= warningSpeed;
  q('.c-belt').forEach(b => { b.classList.toggle('na', !data.hasBelt); b.classList.toggle('ok', !!data.belt); b.classList.toggle('warn', warn); });
  alertOn = warn; hud.classList.toggle('alert', warn);
  if (warn && S.sound && beltSoundAllowed && Date.now() - lastBeep > 2400) { lastBeep = Date.now(); beep.currentTime = 0; beep.play().catch(() => {}); }
  if (!warn) beep.pause();
}

/* ================= toast ================= */
let toastT;
function toast(text, kind) {
  const t = $('toast'); t.querySelector('span').textContent = text; t.className = kind || 'on';
  void t.offsetWidth; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ================= visibility + placement ================= */
function show(v) { visible = v; if (!v) { beep.pause(); alertOn = false; hud.classList.remove('alert'); } applyVisibility(); }
function applyVisibility() {
  const on = studio || (S.enabled && visible && data);
  hud.classList.toggle('hidden', !on);
  compassEl.classList.toggle('hidden', !on);
}
function place() {
  hud.style.transform = `scale(${S.scale})`;
  hud.style.opacity = S.opacity;
  const w = hud.offsetWidth * S.scale, h = hud.offsetHeight * S.scale;
  hud.style.left = (S.ax * Math.max(0, innerWidth - w)) + 'px';
  hud.style.top = (S.ay * Math.max(0, innerHeight - h)) + 'px';
}
addEventListener('resize', place);
let drag = null;
hud.addEventListener('mousedown', e => {
  if (!studio) return;
  const r = hud.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
  hud.classList.add('dragging'); e.preventDefault();
});
addEventListener('mousemove', e => {
  if (!drag) return;
  const w = hud.offsetWidth * S.scale, h = hud.offsetHeight * S.scale;
  S.ax = clamp((e.clientX - drag.dx) / Math.max(1, innerWidth - w));
  S.ay = clamp((e.clientY - drag.dy) / Math.max(1, innerHeight - h));
  place(); syncStudio();
});
addEventListener('mouseup', () => { if (drag) { drag = null; hud.classList.remove('dragging'); save(); } });

/* ================= apply settings ================= */
function applyAll() {
  if (!STYLES[S.style]) S.style = 'flux';
  const lay = STYLES[S.style], key = lay + ':' + S.units;
  hud.dataset.style = S.style; hud.dataset.layout = lay; compassEl.dataset.style = S.style;
  compassEl.style.opacity = S.opacity;
  applyAccent();
  if (key !== builtKey) {
    builtKey = key; layout = LAYOUTS[lay];
    body.innerHTML = layout.html(); layout.init(body);
    shownSpeed = -1; lastGear = '';
    if (data) render(data);
  }
  translate();
  setText('.b-unit', S.units === 'mph' ? 'MPH' : 'KM/H');
  setText('.b-style', L().styles[S.style][0].toUpperCase());
  hud.classList.toggle('no-shift', !S.shift);
  compassEl.classList.toggle('off', !S.compass && !S.street && !S.clock);
  compassEl.classList.toggle('no-tape', !S.compass);
  compassEl.classList.toggle('no-street', !S.street);
  compassEl.classList.toggle('no-clock', !S.clock);
  shownSpeed = -1;
  if (data) renderCruise(data.cruise);
  place(); applyVisibility();
}
function translate() {
  const l = L();
  document.querySelectorAll('[data-i]').forEach(el => { const v = l[el.dataset.i]; if (typeof v === 'string' && el.textContent !== v) el.textContent = v; });
}
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => post('save', S), 250); }
function set(k, v) {
  if (k === 'style' && STYLES[v] !== STYLES[S.style]) { const h = HOME[STYLES[v]]; S.ax = h[0]; S.ay = h[1]; }
  S[k] = v; applyAll(); if (k === 'lang') buildStudio(); syncStudio(); save();
}

/* ================= studio ================= */
const PREVIEW = {
  flux: `<svg viewBox="0 0 80 44"><rect x="2" y="2" width="76" height="40" rx="9" class="pv-panel"/><rect x="2" y="2" width="76" height="40" rx="9" class="pv-edge"/><text x="10" y="27" class="pv-num">137</text><path d="M10 35 Q40 29 70 35" class="pv-arc"/></svg>`,
  phantom: `<svg viewBox="0 0 80 44"><text x="10" y="27" class="pv-num pv-glow">137</text><path d="M10 35 Q40 29 70 35" class="pv-arc"/></svg>`,
  holo: `<svg viewBox="0 0 80 44"><path d="M8 4 L76 2 L74 42 L4 40Z" class="pv-holo"/><text x="12" y="27" class="pv-num pv-holo-t">137</text><path d="M10 35 Q40 30 70 34" class="pv-arc"/></svg>`,
  carbon: `<svg viewBox="0 0 80 44"><path d="M9 2H78V35L71 42H2V9Z" class="pv-carbon"/><rect x="2" y="9" width="2.5" height="33" class="pv-acc"/><text x="11" y="27" class="pv-num" font-style="italic">137</text><path d="M10 35 Q40 29 70 35" class="pv-arc"/></svg>`,
  orbit: `<svg viewBox="0 0 80 44"><circle cx="40" cy="22" r="19" class="pv-panel"/><path d="${arc(40, 22, 17, -135, 135)}" class="pv-trk"/><path d="${arc(40, 22, 17, -135, 60)}" class="pv-arc"/><text x="40" y="26" class="pv-num pv-c">88</text></svg>`,
  horizon: `<svg viewBox="0 0 80 44"><text x="40" y="22" class="pv-num pv-c">137</text><path d="M4 31H36M44 31H76" class="pv-trk"/><path d="M14 31H36M44 31H66" class="pv-arc"/></svg>`,
  chrono: `<svg viewBox="0 0 80 44"><circle cx="40" cy="22" r="19" class="pv-dial"/><path d="${arc(40, 22, 15, -135, 135)}" class="pv-tk"/><path d="M40 22 L52 12" class="pv-needle"/><circle cx="40" cy="22" r="2.2" class="pv-hub"/></svg>`,
  apex: `<svg viewBox="0 0 80 44"><path d="M8 2H78L72 42H2Z" class="pv-carbon"/>${Array.from({ length: 12 }, (_, i) => `<rect x="${10 + i * 5}" y="${13 - i * .7}" width="3" height="${2 + i * .7}" transform="skewX(-15)" class="${i < 9 ? 'pv-acc' : 'pv-red'}"/>`).join('')}<text x="10" y="35" class="pv-num" font-style="italic">137</text></svg>`,
  glass: `<svg viewBox="0 0 80 44"><rect x="2" y="8" width="76" height="28" rx="14" class="pv-glass"/><path d="${arc(17, 22, 9, -140, 140)}" class="pv-trk"/><path d="${arc(17, 22, 9, -140, 70)}" class="pv-arc"/><text x="35" y="28" class="pv-num">137</text></svg>`,
  halo: `<svg viewBox="0 0 80 44"><path d="${arc(80, 44, 40, -90, 0)}" class="pv-trk"/><path d="${arc(80, 44, 40, -90, -25)}" class="pv-arc"/><path d="${arc(80, 44, 45, -90, 0)}" class="pv-tk"/><text x="76" y="40" class="pv-num" text-anchor="end">88</text></svg>`,
  aero: `<svg viewBox="0 0 80 44"><path d="M18 3V41M14 8H18M15 14H18M14 20H18M15 26H18M14 32H18M15 38H18" class="pv-aero"/><path d="M20 15H48L53 22L48 29H20Z" class="pv-aero-box"/><text x="24" y="27" class="pv-num pv-aero-t">137</text><path d="M60 38V30M64 38V24M68 38V18M72 38V12" class="pv-aero"/></svg>`
};
const ANCHORS = [[.015, .03], [.5, .03], [.985, .03], [.015, .5], [.5, .5], [.985, .5], [.015, .965], [.5, .985], [.985, .965]];
function buildStudio() {
  const l = L();
  $('styles').innerHTML = '';
  const names = Object.keys(STYLES);
  names.forEach((s, i) => {
    const b = document.createElement('button'); b.className = 'st' + (names.length % 2 && i === names.length - 1 ? ' wide' : ''); b.dataset.v = s;
    b.innerHTML = `<div class="pv pv-${s}">${PREVIEW[s]}</div><b>${l.styles[s][0]}</b><small>${l.styles[s][1]}</small>`;
    b.onclick = () => set('style', s); $('styles').append(b);
  });
  if (!$('swatches').children.length) {
    SWATCHES.forEach(c => { const b = document.createElement('button'); b.className = 'sw'; b.style.background = c; b.dataset.v = c; b.onclick = () => set('accent', c); $('swatches').append(b); });
    ANCHORS.forEach(([x, y]) => { const b = document.createElement('button'); b.dataset.x = x; b.dataset.y = y; b.onclick = () => { S.ax = x; S.ay = y; set('ay', y); }; $('anchors').append(b); });
  }
  translate();
}
function syncStudio() {
  if (!studio) return;
  document.querySelectorAll('.st').forEach(b => b.classList.toggle('active', b.dataset.v === S.style));
  document.querySelectorAll('.sw').forEach(b => b.classList.toggle('active', b.dataset.v.toLowerCase() === S.accent.toLowerCase()));
  document.querySelectorAll('#anchors button').forEach(b => b.classList.toggle('active', Math.abs(+b.dataset.x - S.ax) < .01 && Math.abs(+b.dataset.y - S.ay) < .01));
  document.querySelectorAll('#units button').forEach(b => b.classList.toggle('active', b.dataset.v === S.units));
  const lang = I18N[S.lang] ? S.lang : (I18N[serverLocale] ? serverLocale : 'en');
  document.querySelectorAll('#lang button').forEach(b => b.classList.toggle('active', b.dataset.v === lang));
  $('hue').value = Math.round(hexToHsl(S.accent)[0]);
  $('scale').value = S.scale; $('scaleVal').textContent = Math.round(S.scale * 100) + '%';
  $('opacity').value = S.opacity; $('opacityVal').textContent = Math.round(S.opacity * 100) + '%';
  document.querySelectorAll('[data-t]').forEach(i => i.checked = !!S[i.dataset.t]);
}
$('hue').oninput = e => set('accent', hslToHex(+e.target.value, 92, 64));
$('scale').oninput = e => set('scale', +e.target.value);
$('opacity').oninput = e => set('opacity', +e.target.value);
document.querySelectorAll('#units button').forEach(b => b.onclick = () => set('units', b.dataset.v));
document.querySelectorAll('#lang button').forEach(b => b.onclick = () => set('lang', b.dataset.v));
document.querySelectorAll('[data-t]').forEach(i => i.onchange = () => set(i.dataset.t, i.checked));
$('resetBtn').onclick = () => { S = { ...DEF }; applyAll(); buildStudio(); syncStudio(); save(); };
function closeStudio() {
  if (!studio) return;
  studio = false; studioEl.hidden = true; hud.classList.remove('editable');
  if (demo) { demo = false; data = null; visible = false; }
  applyVisibility(); post('close');
}
$('closeBtn').onclick = closeStudio; $('doneBtn').onclick = closeStudio;
addEventListener('keydown', e => { if (e.key === 'Escape') closeStudio(); });

/* demo values while the studio is open on foot */
let demoT0 = 0;
function startDemo() { if (demo) return; demo = true; demoT0 = performance.now(); demoTick(); }
function demoTick() {
  if (!demo) return;
  const t = (performance.now() - demoT0) / 1000, p = (t * .3) % 1, g = 1 + Math.floor(t * .3) % 6;
  render({ speed: (g * 30 + p * 30) / 3.6, rpm: .3 + p * .68, gear: String(g), fuel: 64, engineHealth: 930, engine: true, lights: 1, locked: true,
    belt: true, hasBelt: true, cruise: g >= 4 ? 150 / 3.6 : false, heading: (t * 12) % 360,
    street: 'Vinewood Blvd', cross: 'Alta St', zone: 'Downtown Vinewood', time: '21:47' });
  setTimeout(demoTick, 80);
}

/* ================= messages ================= */
addEventListener('message', ({ data: d }) => {
  if (!d || !d.type) return;
  switch (d.type) {
    case 'init':
      serverLocale = d.locale || 'en';
      DEF = { ...S, ...d.defaults }; S = { ...DEF, ...d.settings };
      keys = d.keys || keys; warningSpeed = d.warningSpeed ?? 15; beltSoundAllowed = d.beltSound !== false;
      beltEnabled = d.beltEnabled !== false; cruiseEnabled = d.cruiseEnabled !== false;
      $('keyBelt').textContent = keys.belt; $('keyCruise').textContent = keys.cruise;
      hud.classList.toggle('no-belt', !beltEnabled);
      buildStudio(); applyAll(); break;
    case 'update':
      demo = false;
      if (!visible) { visible = true; }
      render(d); applyVisibility(); break;
    case 'hide':
      if (studio) { startDemo(); break; }
      data = null; show(false); break;
    case 'belt':
      if (data) data.belt = d.belt;
      if (!d.silent) { click(d.belt); toast(d.label, d.belt ? 'on' : 'off'); q('.c-belt').forEach(b => { b.classList.remove('snap'); void b.offsetWidth; b.classList.add('snap'); }); }
      renderBelt(); break;
    case 'cruise':
      if (data) data.cruise = d.speed;
      renderCruise(d.speed); break;
    case 'toast':
      toast(d.text, d.kind); break;
    case 'studio':
      studio = true; S = { ...S, ...d.settings }; studioEl.hidden = false; hud.classList.add('editable');
      buildStudio(); applyAll(); syncStudio();
      if (!d.inVehicle) startDemo();
      applyVisibility(); break;
  }
});

document.fonts && document.fonts.ready.then(place);
post('ready');
