// Motion layer (v3). Adds presentation effects without touching app logic.
// Each effect checks prefers-reduced-motion and degrades to static content.

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

// ---------- 1. Word-by-word reveal: elements with class "wr" ----------
// Splits plain text into word spans. Elements must contain text only.
$$('.wr').forEach((el) => {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words
    .map((w, i) => `<span class="w" aria-hidden="true" style="--i:${i}">${w}</span>`)
    .join(' ');
});

// ---------- 2. Quote: wrap each line in a mask for a slide-up reveal ----------
$$('.quote').forEach((q) => {
  // Lines are split by <br>; if none, the whole quote is one line.
  const html = q.innerHTML;
  const parts = html.split(/<br\s*\/?>/i);
  q.innerHTML = parts
    .map((p, i) => `<span class="ln"><span style="--i:${i}">${p.trim()}</span></span>`)
    .join('');
});

// ---------- 3. Reveal observer for new effect classes ----------
const seen = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add('in');
      seen.unobserve(e.target);
    }
  });
}, { threshold: 0.2 });
$$('.wr, .quote, .clip, .draw').forEach((el) => seen.observe(el));

// ---------- 4. Count-up numbers: <b data-count="2000" data-prefix="₹"> ----------
function countUp(el) {
  const target = parseFloat(el.dataset.count) || 0;
  const prefix = el.dataset.prefix || '';
  const suffix = el.dataset.suffix || '';
  const dur = 1400;
  const start = performance.now();
  const fmt = (n) => prefix + Math.round(n).toLocaleString('en-IN') + suffix;
  if (reduce) { el.textContent = fmt(target); return; }
  function tick(now) {
    const p = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(target * eased);
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
const counters = $$('[data-count]');
const cIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      countUp(e.target);
      cIO.unobserve(e.target);
    }
  });
}, { threshold: 0.6 });
counters.forEach((el) => cIO.observe(el));

// ---------- 5. Cursor glow ----------
if (!reduce && window.matchMedia('(pointer: fine)').matches) {
  const glow = document.createElement('div');
  glow.className = 'glow';
  document.body.appendChild(glow);
  let gx = window.innerWidth / 2, gy = window.innerHeight / 2, tx = gx, ty = gy;
  window.addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    glow.classList.add('on');
  }, { passive: true });
  window.addEventListener('pointerleave', () => glow.classList.remove('on'));
  (function loop() {
    gx += (tx - gx) * 0.12;
    gy += (ty - gy) * 0.12;
    glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
    requestAnimationFrame(loop);
  })();
}

// ---------- 6. Tilt cards (.tilt) with a light that follows the pointer ----------
if (!reduce && window.matchMedia('(pointer: fine)').matches) {
  $$('.tilt').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', px * 100 + '%');
      card.style.setProperty('--my', py * 100 + '%');
      const rx = (0.5 - py) * 6;
      const ry = (px - 0.5) * 8;
      card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

// ---------- 7. Magnetic buttons ----------
if (!reduce && window.matchMedia('(pointer: fine)').matches) {
  $$('.btn').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.22;
      const y = (e.clientY - r.top - r.height / 2) * 0.3;
      btn.style.transform = `translate(${x}px, ${y}px)`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
  });
}

// ---------- 8. Parallax on scroll: elements with data-speed ----------
const parallax = $$('[data-speed]');
if (!reduce && parallax.length) {
  let ticking = false;
  function applyParallax() {
    const vh = window.innerHeight;
    parallax.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const speed = parseFloat(el.dataset.speed) || 0;
      const offset = (r.top + r.height / 2 - vh / 2) * speed;
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    });
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(applyParallax); }
  }, { passive: true });
  applyParallax();
}
