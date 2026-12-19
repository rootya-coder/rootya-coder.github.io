/* ═══════════════════════════════════════════════════════════════
   DEEPSEEK / ABYSS — motion, neural field, generative light
   Vanilla JS. No libraries. No network. Everything below is ours.
   ═══════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2;
  /* Full-motion override, explicitly requested by the site owner:
     ignore OS/browser "reduce animations" preferences. Every scene, cursor,
     smooth scroll and transition stays at full strength at all times. */
  const reduceMotion = false;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const time = () => performance.now();

  /* ─────────────────────────────────────────────
     01 · Navigation, scroll progress, depth gauge
     ───────────────────────────────────────────── */
  const header = $('#siteHeader');
  const scrollBar = $('#scrollBar');
  const depthFill = $('#depthFill');
  const depthMarker = $('#depthMarker');
  const depthValue = $('#depthValue');
  const navLinks = $$('.nav-links a[data-section]');
  const tracked = ['manifesto', 'neural', 'facets', 'finale'].map(id => document.getElementById(id));
  let scrollQueued = false;

  function renderScroll() {
    scrollQueued = false;
    const y = window.scrollY || document.documentElement.scrollTop;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const global = clamp(y / max, 0, 1);
    scrollBar.style.transform = `scaleX(${global})`;
    header.classList.toggle('scrolled', y > 32);
    if (depthFill) depthFill.style.transform = `scaleY(${global})`;
    if (depthMarker) depthMarker.style.top = `${global * 100}%`;
    if (depthValue) depthValue.textContent = String(Math.round(global * 10994)).padStart(4, '0');
    let active = '';
    for (const sec of tracked) {
      if (sec && sec.getBoundingClientRect().top <= window.innerHeight * 0.46) active = sec.id;
    }
    if (y > window.innerHeight * 0.25 && y < window.innerHeight * 0.8) active = '';
    navLinks.forEach(a => a.classList.toggle('is-active', a.dataset.section === active));
  }
  function queueScroll() {
    if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(renderScroll); }
  }
  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll, { passive: true });
  renderScroll();

  /* mobile navigation */
  const menuBtn = $('#menuBtn');
  const mobileMenu = $('#mobileMenu');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    mobileMenu.classList.toggle('open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('menu-open', open);
  }
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  $$('#mobileMenu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  window.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ─────────────────────────────────────────────
     02 · Scroll reveals & typographic cascade
     ───────────────────────────────────────────── */
  const revealEls = $$('[data-reveal]');
  revealEls.forEach(el => {
    if (el.classList.contains('bento-card')) {
      const order = [...el.parentElement.children].indexOf(el);
      el.style.setProperty('--delay', `${order * 95}ms`);
    }
  });
  const revealObs = new IntersectionObserver((entries, obs) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        obs.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  revealEls.forEach(el => revealObs.observe(el));

  const statement = $('.manifesto-statement');
  if (statement) {
    let wordIndex = 0;
    const split = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) {
          if (!child.textContent.trim()) return;
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (!part.trim()) { frag.appendChild(document.createTextNode(' ')); return; }
            const span = document.createElement('span');
            span.className = 'word';
            span.style.setProperty('--wi', wordIndex++);
            span.textContent = part;
            frag.appendChild(span);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) split(child);
      });
    };
    split(statement);
    const wordObs = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { statement.classList.add('in-view'); wordObs.disconnect(); } });
    }, { threshold: 0.22 });
    wordObs.observe(statement);
  }

  /* ─────────────────────────────────────────────
     03 · Custom pointer: soft ring + magnetic pull
     ───────────────────────────────────────────── */
  const dot = $('#cursorDot');
  const ring = $('#cursorRing');
  const pointer = { x: innerWidth / 2, y: innerHeight / 2, rx: innerWidth / 2, ry: innerHeight / 2, seen: false };
  if (finePointer && !reduceMotion) {
    document.body.classList.add('has-cursor');
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      pointer.x = e.clientX; pointer.y = e.clientY;
      if (!pointer.seen) { pointer.rx = e.clientX; pointer.ry = e.clientY; pointer.seen = true; }
      dot.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0) translate(-50%,-50%)`;
    }, { passive: true });
    function cursorLoop() {
      pointer.rx = lerp(pointer.rx, pointer.x, 0.18);
      pointer.ry = lerp(pointer.ry, pointer.y, 0.18);
      ring.style.transform = `translate3d(${pointer.rx}px,${pointer.ry}px,0) translate(-50%,-50%)`;
      requestAnimationFrame(cursorLoop);
    }
    requestAnimationFrame(cursorLoop);
    const hoverSelector = 'a,button,[data-tilt],.field-shell,.skip-link';
    document.addEventListener('pointerover', e => {
      const hit = e.target.closest && e.target.closest(hoverSelector);
      document.body.classList.toggle('cursor-hover', !!hit);
      const ringText = $('span', ring);
      if (ringText) ringText.textContent = hit && hit.matches('.bento-card') ? 'СМОТРЕТЬ' : hit && hit.matches('.field-shell') ? 'КАСАТЬСЯ' : '';
    });
  }

  $$('[data-magnetic]').forEach(el => {
    if (!finePointer || reduceMotion) return;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      el.style.setProperty('--mag-x', `${(dx * 9).toFixed(2)}px`);
      el.style.setProperty('--mag-y', `${(dy * 7).toFixed(2)}px`);
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--mag-x', '0px');
      el.style.setProperty('--mag-y', '0px');
    });
  });

  $$('[data-tilt]').forEach(card => {
    if (!finePointer || reduceMotion) return;
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const nx = clamp((e.clientX - r.left) / r.width, 0, 1);
      const ny = clamp((e.clientY - r.top) / r.height, 0, 1);
      card.style.setProperty('--mx', `${((e.clientX - r.left) / r.width * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`);
      card.style.transform = `perspective(1200px) rotateX(${((0.5 - ny) * 2.2).toFixed(3)}deg) rotateY(${((nx - 0.5) * 2.8).toFixed(3)}deg) translateY(-4px)`;
      const aperture = $('.aperture', card);
      if (aperture) {
        aperture.style.setProperty('--ax', ((nx - 0.5) * 1.8).toFixed(3));
        aperture.style.setProperty('--ay', ((ny - 0.5) * 1.8).toFixed(3));
      }
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
      const aperture = $('.aperture', card);
      if (aperture) { aperture.style.setProperty('--ax', '0'); aperture.style.setProperty('--ay', '0'); }
    });
  });

  /* ─────────────────────────────────────────────
     04 · Generative hero: a living bioluminescent vortex
     ───────────────────────────────────────────── */
  class AbyssOrb {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.w = 0; this.h = 0; this.dpr = 1;
      this.vortex = []; this.motes = [];
      this.t = 0;
      this.energy = 0;
      this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      this.visible = true;
      this.last = time();
      this.colors = ['255,211,148', '108,251,235', '75,178,255', '118,243,213'];
      this.resize();
      new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
      window.addEventListener('pointermove', e => {
        this.pointer.tx = clamp((e.clientX / this.w - 0.5) * 2, -1, 1);
        this.pointer.ty = clamp((e.clientY / this.h - 0.5) * 2, -1, 1);
      }, { passive: true });
      new IntersectionObserver(entries => { this.visible = entries[0].isIntersecting; }, { threshold: 0.01 }).observe(canvas);
      document.addEventListener('visibilitychange', () => { this.last = time(); });
      this.frame = this.frame.bind(this);
      requestAnimationFrame(this.frame);
    }
    resize() {
      const r = this.canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      this.w = r.width; this.h = r.height;
      this.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const mobile = this.w < 700;
      this.cx = this.w * (mobile ? 0.68 : 0.722);
      this.cy = this.h * (mobile ? 0.37 : 0.502);
      this.R = Math.min(this.w * (mobile ? 0.56 : 0.293), this.h * (mobile ? 0.34 : 0.475));
      this.tilt = mobile ? -0.11 : -0.155;
      this.squash = mobile ? 0.78 : 0.66;
      if (!this.vortex.length) this.seed(mobile ? 560 : 1320);
      if (!this.motes.length) this.seedMotes(mobile ? 46 : 105);
    }
    seed(n) {
      this.vortex = Array.from({ length: n }, () => {
        const radial = Math.pow(Math.random(), 0.68);
        const r = 0.085 + radial * 0.935;
        let palette;
        const pick = Math.random();
        if (r < 0.31) palette = pick < 0.78 ? 0 : 3;
        else if (r < 0.58) palette = pick < 0.74 ? 1 : 2;
        else palette = pick < 0.7 ? 2 : 1;
        return {
          r,
          theta: Math.random() * TAU,
          speed: (0.00095 / (0.19 + r * 1.03)) * (0.74 + Math.random() * 0.55),
          trail: 85 + Math.random() * 320,
          size: 0.34 + Math.pow(Math.random(), 2.1) * 1.48,
          alpha: 0.105 + Math.random() * 0.52,
          color: palette,
          twinkle: Math.random() * TAU,
          seed: Math.random()
        };
      }).sort((a, b) => b.r - a.r);
    }
    seedMotes(n) {
      this.motes = Array.from({ length: n }, () => ({
        x: Math.random(), y: Math.random(),
        vx: (Math.random() - 0.5) * 0.012,
        vy: -(0.005 + Math.random() * 0.026),
        size: 0.35 + Math.random() * 1.25,
        alpha: 0.12 + Math.random() * 0.38,
        phase: Math.random() * TAU,
        warm: Math.random() < 0.13
      }));
    }
    burst(strength = 1) {
      this.energy = Math.min(1.5, this.energy + strength);
    }
    project(r, theta, parallax = 1) {
      const rr = r * this.R;
      const mx = Math.cos(theta) * rr;
      const my = Math.sin(theta) * rr * this.squash;
      const c = Math.cos(this.tilt), s = Math.sin(this.tilt);
      return [
        this.cx + mx * c - my * s + this.pointer.x * (8 + r * 16) * parallax,
        this.cy + mx * s + my * c + this.pointer.y * (5 + r * 12) * parallax
      ];
    }
    frame(now) {
      requestAnimationFrame(this.frame);
      if (!this.visible || document.hidden || !this.w) { this.last = now; return; }
      const dt = Math.min(50, now - this.last);
      this.last = now;
      if (reduceMotion && this.t > 100) return;
      this.t += dt;
      this.energy *= Math.exp(-dt / 620);
      this.pointer.x = lerp(this.pointer.x, this.pointer.tx, 0.028);
      this.pointer.y = lerp(this.pointer.y, this.pointer.ty, 0.028);
      this.draw(this.t, dt);
    }
    draw(t, dt) {
      const ctx = this.ctx, W = this.w, H = this.h, cx = this.cx, cy = this.cy, R = this.R;
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      /* atmosphere — a breath of light far beyond the disc */
      const halo = ctx.createRadialGradient(cx, cy, R * 0.04, cx, cy, R * 1.34);
      halo.addColorStop(0, 'rgba(255,214,157,.115)');
      halo.addColorStop(0.2, 'rgba(74,242,226,.085)');
      halo.addColorStop(0.49, 'rgba(41,151,255,.065)');
      halo.addColorStop(0.79, 'rgba(36,117,214,.025)');
      halo.addColorStop(1, 'rgba(10,50,90,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.36, 0, TAU); ctx.fill();

      /* gossamer orbits, barely there */
      for (let ring = 1; ring <= 5; ring++) {
        const rr = ring / 5.6;
        ctx.beginPath();
        for (let k = 0; k <= 96; k++) {
          const [x, y] = this.project(rr, (k / 96) * TAU, 0.3);
          k === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(121,247,234,${0.036 - ring * 0.004})`;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }

      /* luminous plankton crossing the entire hero */
      for (const m of this.motes) {
        m.x += m.vx * dt / 1000; m.y += m.vy * dt / 1000;
        if (m.y < -0.03) { m.y = 1.03; m.x = Math.random(); }
        if (m.x < -0.03) m.x = 1.03; else if (m.x > 1.03) m.x = -0.03;
        const tw = 0.5 + 0.5 * Math.sin(t * 0.0011 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x * W, m.y * H, m.size, 0, TAU);
        ctx.fillStyle = m.warm ? `rgba(255,206,143,${m.alpha * tw})` : `rgba(160,247,240,${m.alpha * tw})`;
        ctx.fill();
      }

      /* vortex particles: each one is a short comet of liquid light */
      const energy = this.energy;
      ctx.lineCap = 'round';
      for (const p of this.vortex) {
        const theta = p.theta + t * p.speed * (1 + energy * 0.45);
        const dtheta = p.speed * p.trail * (1 + energy * 0.65);
        const steps = 4;
        ctx.beginPath();
        for (let k = 0; k <= steps; k++) {
          const a = theta - dtheta * (1 - k / steps);
          const breath = 1 + Math.sin(a * 5 + p.twinkle + t * 0.00022) * 0.012;
          const [x, y] = this.project(p.r * breath, a);
          k === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        const twinkle = 0.72 + 0.28 * Math.sin(t * 0.0018 + p.twinkle);
        const edgeFade = p.r > 0.9 ? 1 - (p.r - 0.9) * 4.2 : 1;
        const a = clamp(p.alpha * twinkle * edgeFade * (0.84 + energy * 0.55), 0, 1);
        ctx.strokeStyle = `rgba(${this.colors[p.color]},${a})`;
        ctx.lineWidth = p.size * (1 + energy * 0.15);
        ctx.stroke();
        if (p.seed > 0.84) {
          const [hx, hy] = this.project(p.r, theta);
          ctx.beginPath(); ctx.arc(hx, hy, p.size * 0.78, 0, TAU);
          ctx.fillStyle = `rgba(235,255,250,${a * 0.9})`; ctx.fill();
        }
      }

      /* gravitational heart: warm singularity wrapped in cold light */
      const pulse = 1 + Math.sin(t * 0.00126) * 0.04 + energy * 0.12;
      const coreR = R * 0.245 * pulse;
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
      core.addColorStop(0, `rgba(255,250,232,${0.97})`);
      core.addColorStop(0.075, `rgba(255,223,167,${0.94})`);
      core.addColorStop(0.19, `rgba(255,171,102,${0.56})`);
      core.addColorStop(0.37, `rgba(92,246,228,${0.23 + energy * 0.07})`);
      core.addColorStop(0.65, 'rgba(38,150,224,.075)');
      core.addColorStop(1, 'rgba(12,57,104,0)');
      ctx.fillStyle = core;
      ctx.beginPath(); ctx.arc(cx, cy, coreR, 0, TAU); ctx.fill();

      ctx.beginPath();
      ctx.ellipse(cx, cy, R * 0.116 * pulse, R * 0.116 * pulse * this.squash, this.tilt, 0, TAU);
      ctx.strokeStyle = `rgba(255,238,204,${0.67 + energy * 0.18})`;
      ctx.lineWidth = 1.35;
      ctx.stroke();

      /* anamorphic glint */
      const glint = ctx.createLinearGradient(cx - R * 0.57, cy, cx + R * 0.57, cy);
      glint.addColorStop(0, 'rgba(80,242,229,0)');
      glint.addColorStop(0.42, 'rgba(199,255,246,.02)');
      glint.addColorStop(0.5, `rgba(255,242,213,${0.5 + energy * 0.22})`);
      glint.addColorStop(0.58, 'rgba(199,255,246,.02)');
      glint.addColorStop(1, 'rgba(80,242,229,0)');
      ctx.strokeStyle = glint;
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(cx - R * 0.57, cy); ctx.lineTo(cx + R * 0.57, cy); ctx.stroke();
      ctx.restore();
    }
  }
  const orbCanvas = $('#abyssCanvas');
  let heroOrb = null;
  if (orbCanvas) heroOrb = new AbyssOrb(orbCanvas);

  /* ─────────────────────────────────────────────
     05 · SYNTHESIS FIELD — a hand-built neural organism
     Three topologies: drift, focus, synthesis
     ───────────────────────────────────────────── */
  class SynapseField {
    constructor(canvas) {
      this.canvas = canvas;
      this.stage = canvas.parentElement;
      this.ctx = canvas.getContext('2d');
      this.w = 0; this.h = 0; this.dpr = 1;
      this.nodes = []; this.layouts = [[], [], []];
      this.pulses = [];
      this.mode = 0;
      this.visible = false;
      this.last = time();
      this.t = 0;
      this.fpsClock = 0;
      this.pointer = { x: -9999, y: -9999, active: false };
      this.colors = [
        { rgb: '98,255,233', hot: '202,255,247', sprite: this.makeSprite('98,255,233') },
        { rgb: '255,197,128', hot: '255,238,207', sprite: this.makeSprite('255,197,128') },
        { rgb: '167,255,211', hot: '229,255,236', sprite: this.makeSprite('167,255,211') }
      ];
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.stage);
      new IntersectionObserver(entries => {
        this.visible = entries[0].isIntersecting;
        this.last = time();
      }, { threshold: 0.02 }).observe(this.stage);
      this.bind();
      this.frame = this.frame.bind(this);
      requestAnimationFrame(this.frame);
    }
    makeSprite(rgb) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,.98)');
      g.addColorStop(0.12, `rgba(${rgb},.92)`);
      g.addColorStop(0.32, `rgba(${rgb},.36)`);
      g.addColorStop(0.64, `rgba(${rgb},.085)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      return c;
    }
    resize() {
      const r = this.stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      this.w = r.width; this.h = r.height;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (!this.nodes.length) this.seed(this.w < 680 ? 82 : this.w < 1100 ? 104 : 132);
      this.computeLayouts();
      this.nodes.forEach((n, i) => {
        const target = this.layouts[this.mode][i];
        if (!n.ready) { n.x = target.x + (Math.random() - 0.5) * 30; n.y = target.y + (Math.random() - 0.5) * 30; n.ready = true; }
      });
      if (reduceMotion) this.draw();
    }
    seed(n) {
      this.nodes = Array.from({ length: n }, (_, i) => ({
        i, x: 0, y: 0, vx: 0, vy: 0,
        phase: Math.random() * TAU,
        freq: 0.55 + Math.random() * 0.8,
        size: 1.2 + Math.random() * 1.55,
        energy: 0.15 + Math.random() * 0.25,
        color: Math.random() < 0.075 ? 1 : 0,
        ready: false
      }));
    }
    computeLayouts() {
      const { w, h } = this;
      const n = this.nodes.length;
      const mobile = w < 680;
      const cx = w * 0.5, cy = h * (mobile ? 0.46 : 0.485);
      const R = Math.min(w * (mobile ? 0.405 : 0.335), h * (mobile ? 0.275 : 0.365));

      /* 0 — DRIFT : organic Fibonacci constellation, wider than tall */
      const drift = [];
      for (let i = 0; i < n; i++) {
        const angle = i * 2.399963229728653 + 0.4;
        const radius = Math.sqrt((i + 0.5) / n);
        drift.push({
          x: cx + Math.cos(angle) * radius * R * (mobile ? 1.03 : 1.82) + Math.sin(i * 1.7) * 10,
          y: cy + Math.sin(angle) * radius * R * (mobile ? 1.48 : 1.09)
        });
      }
      /* 1 — FOCUS : a luminous iris with concentric neural rings */
      const focus = [];
      const ringCounts = [1, 10, 22, 34, 65];
      const ringScale = [0.04, 0.27, 0.52, 0.78, 1.08];
      let idx = 0;
      for (let ring = 0; ring < ringCounts.length && idx < n; ring++) {
        for (let j = 0; j < ringCounts[ring] && idx < n; j++, idx++) {
          const a = (j / ringCounts[ring]) * TAU + ring * 0.24;
          focus.push({
            x: cx + Math.cos(a) * R * ringScale[ring],
            y: cy + Math.sin(a) * R * ringScale[ring] * (mobile ? 1.03 : 0.91)
          });
        }
      }
      /* 2 — SYNTHESIS : thinking crystallises into an ordered lattice */
      const synthesis = [];
      const cols = Math.ceil(Math.sqrt(n * (mobile ? 0.86 : 1.74)));
      const rows = Math.ceil(n / cols);
      const spanX = w * (mobile ? 0.75 : 0.64);
      const spanY = Math.min(h * 0.48, rows * (mobile ? 24 : 32));
      for (let i = 0; i < n; i++) {
        const col = i % cols, row = Math.floor(i / cols);
        const wave = Math.sin(col * 0.72 + row * 0.48) * 10;
        synthesis.push({
          x: cx + (col / Math.max(1, cols - 1) - 0.5) * spanX,
          y: cy + (row / Math.max(1, rows - 1) - 0.5) * spanY + wave
        });
      }
      this.layouts = [drift, focus, synthesis];
    }
    setMode(mode) {
      this.mode = clamp(Number(mode) || 0, 0, 2);
      this.stage.dataset.mode = String(this.mode);
      const snapshot = this.pointer;
      this.pulses.push({ x: this.w / 2, y: this.h / 2, r: 0, speed: 6.2, alpha: 0.85, wake: true });
      this.nodes.forEach(n => { n.energy = Math.max(n.energy, 0.42); });
      if (reduceMotion) this.draw();
      return snapshot;
    }
    local(e) {
      const r = this.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    bind() {
      this.canvas.addEventListener('pointermove', e => {
        const p = this.local(e);
        this.pointer.x = p.x; this.pointer.y = p.y; this.pointer.active = true;
      }, { passive: true });
      this.canvas.addEventListener('pointerleave', () => { this.pointer.active = false; });
      this.canvas.addEventListener('pointerdown', e => {
        if (e.button !== undefined && e.button !== 0) return;
        const p = this.local(e);
        this.ignite(p.x, p.y);
        this.pointer.x = p.x; this.pointer.y = p.y; this.pointer.active = true;
      });
      this.canvas.addEventListener('pointercancel', () => { this.pointer.active = false; });
    }
    ignite(x, y) {
      this.pulses.push({ x, y, r: 0, speed: 4.8, alpha: 1, wake: false });
      this.pulses.push({ x, y, r: 8, speed: 2.35, alpha: 0.45, wake: false });
      const r = Math.hypot(this.w, this.h);
      this.nodes.forEach(n => {
        const d = Math.hypot(n.x - x, n.y - y);
        if (d < r * 0.44) n.energy = Math.max(n.energy, 0.95 - d / (r * 0.56));
      });
      if (this.pulses.length > 16) this.pulses.splice(0, this.pulses.length - 16);
    }
    frame(now) {
      requestAnimationFrame(this.frame);
      if (!this.visible || document.hidden || !this.w) { this.last = now; return; }
      let dt = Math.min(42, now - this.last);
      this.last = now;
      if (reduceMotion) return;
      this.t += dt;
      this.update(dt);
      this.draw();
    }
    update(dt) {
      const f = dt / 16.6667;
      const { w, h, mode } = this;
      const layout = this.layouts[mode];
      const mobile = w < 680;
      for (const n of this.nodes) {
        const target = layout[n.i];
        const t = this.t * 0.001;
        let tx = target.x, ty = target.y;
        if (mode === 0) {
          /* gentle Brownian breathing without losing cohesion */
          tx += Math.sin(t * n.freq * 0.57 + n.phase) * (mobile ? 10 : 18);
          ty += Math.cos(t * n.freq * 0.46 + n.phase * 1.3) * (mobile ? 10 : 17);
        } else if (mode === 1) {
          tx += Math.cos(t * n.freq * 0.5 + n.phase) * 3.2;
          ty += Math.sin(t * n.freq * 0.5 + n.phase) * 3.2;
        } else {
          ty += Math.sin(t * n.freq * 1.1 + target.x * 0.025) * 4.2;
        }
        const spring = mode === 0 ? 0.0048 : mode === 1 ? 0.008 : 0.0095;
        n.vx += (tx - n.x) * spring * f;
        n.vy += (ty - n.y) * spring * f;

        /* the observer changes the field */
        if (this.pointer.active && !reduceMotion) {
          const dx = n.x - this.pointer.x, dy = n.y - this.pointer.y;
          const d2 = dx * dx + dy * dy;
          const radius = mobile ? 98 : 154;
          if (d2 < radius * radius && d2 > 1) {
            const d = Math.sqrt(d2);
            const force = (1 - d / radius);
            n.vx += (dx / d) * force * (mode === 1 ? -0.5 : 0.72) * f;
            n.vy += (dy / d) * force * (mode === 1 ? -0.5 : 0.72) * f;
            if (mode === 0) { n.vx += (-dy / d) * force * 0.42 * f; n.vy += (dx / d) * force * 0.42 * f; }
            n.energy = Math.min(1.1, n.energy + force * 0.035 * f);
          }
        }
        for (const p of this.pulses) {
          if (p.wake) continue;
          const dx = n.x - p.x, dy = n.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          const band = Math.abs(d - p.r);
          if (band < 34) {
            const strength = (1 - band / 34) * p.alpha;
            n.vx += (dx / d) * strength * 0.52 * f;
            n.vy += (dy / d) * strength * 0.52 * f;
            n.energy = Math.max(n.energy, 0.25 + strength * 0.95);
          }
        }
        const damping = mode === 0 ? 0.962 : 0.93;
        n.vx *= Math.pow(damping, f);
        n.vy *= Math.pow(damping, f);
        n.x += n.vx * f;
        n.y += n.vy * f;
        n.energy *= Math.pow(0.986, f);
        if (n.energy < 0.12) n.energy += (0.14 - n.energy) * 0.022 * f;
      }
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        p.r += p.speed * f;
        p.alpha *= Math.pow(p.wake ? 0.973 : 0.974, f);
        if (p.alpha < 0.014) this.pulses.splice(i, 1);
      }
    }
    draw() {
      const ctx = this.ctx, { w, h, nodes, mode } = this;
      const c = this.colors[mode];
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      /* synaptic threads */
      const mobile = w < 680;
      const threshold = mode === 0 ? (mobile ? 68 : 105) : mode === 1 ? (mobile ? 61 : 88) : (mobile ? 55 : 70);
      const t2 = threshold * threshold;
      let links = 0;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > t2) continue;
          const d = Math.sqrt(d2);
          const near = 1 - d / threshold;
          const energetic = Math.min(1, (a.energy + b.energy) * 0.5 + 0.46);
          const alpha = near * near * (mode === 1 ? 0.72 : mode === 2 ? 0.68 : 0.62) * energetic;
          if (alpha < 0.01) continue;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(${c.rgb},${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.46 + near * 0.9;
          ctx.stroke();
          links++;
        }
      }
      /* faint local halo at the centre of concentration */
      const haze = ctx.createRadialGradient(w * .5, h * .48, 0, w * .5, h * .48, Math.min(w, h) * .42);
      haze.addColorStop(0, `rgba(${c.rgb},${mode === 2 ? 0.036 : 0.055})`);
      haze.addColorStop(0.5, `rgba(${c.rgb},0.013)`);
      haze.addColorStop(1, `rgba(${c.rgb},0)`);
      ctx.fillStyle = haze; ctx.fillRect(0, 0, w, h);

      /* shockwaves from clicks */
      for (const p of this.pulses) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.strokeStyle = `rgba(${c.hot},${clamp(p.alpha * (p.wake ? .3 : .64), 0, 1)})`;
        ctx.lineWidth = p.wake ? 1.2 : 1.05;
        ctx.stroke();
        if (!p.wake && p.r < Math.max(w, h) * .45) {
          ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0, p.r - 5), 0, TAU);
          ctx.strokeStyle = `rgba(${c.rgb},${p.alpha * .19})`; ctx.stroke();
        }
      }

      /* neurons: halo sprite + incandescent core */
      for (const n of nodes) {
        const active = clamp(n.energy, 0.1, 1.35);
        const pal = mode === 0 && n.color === 1 ? this.colors[0] : c;
        const sprite = n.color === 1 && mode !== 0 ? this.colors[1].sprite : pal.sprite;
        const size = n.size * (7.5 + active * 12.5);
        ctx.globalAlpha = clamp(0.32 + active * 0.66, 0, 1);
        ctx.drawImage(sprite, n.x - size / 2, n.y - size / 2, size, size);
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.size * (0.75 + active * 0.48), 0, TAU);
        ctx.fillStyle = `rgba(244,255,252,${clamp(0.52 + active * 0.46, 0, 1)})`;
        ctx.fill();
      }
      ctx.restore();

      /* live counters, updated a few times per second */
      this.fpsClock += 16;
      if (this.fpsClock > 230) {
        this.fpsClock = 0;
        const nc = $('#nodeCount'), lc = $('#linkCount');
        if (nc) nc.textContent = String(nodes.length).padStart(2, '0');
        if (lc) lc.textContent = String(links).padStart(3, '0');
      }
    }
  }
  const synapseCanvas = $('#synapseCanvas');
  let synapse = null;
  if (synapseCanvas) {
    synapse = new SynapseField(synapseCanvas);
    const captions = [
      '<span>Свободная ассоциация.</span> Поле дрейфует сквозь собственные смыслы.',
      '<span>Внимание сжимает пространство.</span> Каждый нейрон смотрит в одну точку.',
      '<span>Из хаоса рождается структура.</span> Тысячи связей складываются в одну мысль.'
    ];
    const modeCaption = $('#modeCaption');
    $$('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = Number(btn.dataset.mode);
        $$('.mode-btn').forEach(b => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
        synapse.setMode(mode);
        if (modeCaption) modeCaption.innerHTML = captions[mode];
        const live = $('#liveRegion'); if (live) live.textContent = `Режим поля: ${btn.textContent.replace(/^0\\d/, '').trim()}`;
      });
    });
  }

  /* ─────────────────────────────────────────────
     06 · Finale: rising bioluminescent spores
     ───────────────────────────────────────────── */
  class SporeDrift {
    constructor(canvas) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d');
      this.w = 0; this.h = 0; this.dpr = 1; this.visible = false; this.last = time(); this.t = 0;
      this.spores = Array.from({ length: 76 }, () => ({
        x: Math.random(), y: Math.random(), size: .5 + Math.random() * 2.2,
        vy: .006 + Math.random() * .022, sway: 8 + Math.random() * 26, phase: Math.random() * TAU,
        alpha: .1 + Math.random() * .48, warm: Math.random() < .24, tail: Math.random() < .3
      }));
      new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
      this.resize();
      new IntersectionObserver(e => { this.visible = e[0].isIntersecting; this.last = time(); }, { threshold: .01 }).observe(canvas);
      this.frame = this.frame.bind(this); requestAnimationFrame(this.frame);
    }
    resize() {
      const r = this.canvas.getBoundingClientRect(); if (!r.width) return;
      this.w = r.width; this.h = r.height; this.dpr = Math.min(devicePixelRatio || 1, 1.6);
      this.canvas.width = Math.round(r.width * this.dpr); this.canvas.height = Math.round(r.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (reduceMotion) this.draw(0);
    }
    frame(now) {
      requestAnimationFrame(this.frame);
      if (!this.visible || document.hidden || !this.w) { this.last = now; return; }
      const dt = Math.min(48, now - this.last); this.last = now;
      if (reduceMotion) return;
      this.t += dt; this.draw(dt);
    }
    draw(dt) {
      const { ctx, w, h, t } = this; ctx.clearRect(0, 0, w, h);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const s of this.spores) {
        s.y -= s.vy * dt / 1000; if (s.y < -.04) { s.y = 1.04; s.x = Math.random(); }
        const x = s.x * w + Math.sin(t * .00046 + s.phase) * s.sway;
        const y = s.y * h + Math.cos(t * .00036 + s.phase) * 12;
        const tw = .45 + .55 * Math.sin(t * .0012 + s.phase);
        const col = s.warm ? '255,204,144' : '127,252,235';
        if (s.tail) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.sin(t * .00046 + s.phase) * 11, y + s.size * 11 + 5);
          ctx.strokeStyle = `rgba(${col},${s.alpha * tw * .25})`; ctx.lineWidth = s.size * .52; ctx.stroke();
        }
        const r = s.size * 6.5;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(244,255,250,${s.alpha * tw})`);
        g.addColorStop(.18, `rgba(${col},${s.alpha * tw * .88})`);
        g.addColorStop(.51, `rgba(${col},${s.alpha * tw * .18})`);
        g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  }
  const finaleCanvas = $('#finaleCanvas');
  if (finaleCanvas) new SporeDrift(finaleCanvas);

  /* ─────────────────────────────────────────────
     07 · Procedural ambient soundscape (opt-in only)
     Deep drone in D — nothing is downloaded or autoplayed
     ───────────────────────────────────────────── */
  const soundBtn = $('#soundBtn');
  let audio = null, soundOn = false;
  function buildAmbient() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.0001; master.connect(ctx.destination);
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 330; filter.Q.value = 0.72;
    const toneBus = ctx.createGain(); toneBus.gain.value = .72; toneBus.connect(filter); filter.connect(master);
    const freqs = [36.71, 73.42, 110, 146.83, 220.5];
    const gains = [.061, .038, .016, .008, .003];
    const oscillators = [];
    freqs.forEach((hz, i) => {
      const osc = ctx.createOscillator(); osc.type = i === 0 ? 'sine' : i === 3 ? 'triangle' : 'sine'; osc.frequency.value = hz;
      osc.detune.value = i === 1 ? 4 : i === 2 ? -5 : 0;
      const g = ctx.createGain(); g.gain.value = gains[i]; osc.connect(g); g.connect(toneBus); osc.start(); oscillators.push(osc);
    });
    /* soft treated current: filtered noise, like the sea heard through glass */
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate); const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; lastOut = lastOut * .985 + white * .015; data[i] = lastOut * 3.2; }
    const noise = ctx.createBufferSource(); noise.buffer = buffer; noise.loop = true;
    const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 460; nf.Q.value = .72;
    const ng = ctx.createGain(); ng.gain.value = .026; noise.connect(nf); nf.connect(ng); ng.connect(master); noise.start();
    /* slow breathing filter */
    const lfo = ctx.createOscillator(); lfo.frequency.value = .055; const lg = ctx.createGain(); lg.gain.value = 58;
    lfo.connect(lg); lg.connect(filter.frequency); lfo.start();
    return { ctx, master, tones: oscillators };
  }
  async function toggleSound() {
    if (!audio) audio = buildAmbient();
    if (!audio) { if (soundBtn) soundBtn.hidden = true; return; }
    soundOn = !soundOn;
    if (soundOn) await audio.ctx.resume();
    const now = audio.ctx.currentTime;
    audio.master.gain.cancelScheduledValues(now);
    audio.master.gain.setValueAtTime(Math.max(.0001, audio.master.gain.value), now);
    audio.master.gain.exponentialRampToValueAtTime(soundOn ? .72 : .0001, now + (soundOn ? 1.8 : .65));
    if (soundBtn) {
      soundBtn.setAttribute('aria-pressed', String(soundOn));
      soundBtn.setAttribute('aria-label', soundOn ? 'Выключить окружающий звук' : 'Включить окружающий звук');
      const label = $('.sound-label', soundBtn); if (label) label.textContent = soundOn ? 'Звук вкл' : 'Звук';
    }
  }
  if (soundBtn) soundBtn.addEventListener('click', toggleSound);

  /* ─────────────────────────────────────────────
     08 · Finale → surface. Release a pulse into the hero.
     ───────────────────────────────────────────── */
  const orbButton = $('#orbButton');
  if (orbButton) orbButton.addEventListener('click', () => {
    if (heroOrb) heroOrb.burst(1.3);
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  window.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') return;
    if (heroOrb && window.scrollY < window.innerHeight * .9 && e.clientY < window.innerHeight) heroOrb.burst(.72);
  }, { passive: true });
})();
