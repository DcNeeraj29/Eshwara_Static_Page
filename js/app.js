// Eshwara presentation site: page behaviour and scene wiring.
// Three.js scenes live in their own modules so each can be edited or removed alone.
import { initHeroScene } from './hero-scene.js';
import { initLifecycleScene } from './lifecycle-scene.js';
import { initFractionScene } from './fraction-scene.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

// ---------- Scenes (each degrades gracefully if WebGL is unavailable) ----------
const heroCanvas = $('#hero-canvas');
if (heroCanvas) initHeroScene(heroCanvas);

const ring = $('#ring');
const ringCanvas = $('#ring-canvas');
const lifecycle = ringCanvas ? initLifecycleScene(ringCanvas) : { setActive() {} };

const fractionCanvas = $('#fraction-canvas');
const fraction = fractionCanvas ? initFractionScene(fractionCanvas) : { setFraction() { return 0; } };

// ---------- Progress bar & active-section nav ----------
const progress = $('#progress');
const navLinks = $$('#navlinks a');

function onScroll() {
  const h = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
  let current = null;
  $$('section[id]').forEach((s) => {
    const r = s.getBoundingClientRect();
    if (r.top <= window.innerHeight * 0.4 && r.bottom > window.innerHeight * 0.4) current = s.id;
  });
  navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + current));
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ---------- Mobile menu ----------
const toggle = $('#navtoggle');
const nav = $('#navlinks');
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
});
navLinks.forEach((a) => a.addEventListener('click', () => {
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
}));

// ---------- Reveal on scroll ----------
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.15 });
$$('.reveal').forEach((el) => io.observe(el));

// ---------- Lifecycle wheel ----------
const stages = [
  { t: 'Discover', d: 'Browse curated Grade-A commercial assets, each with its location, specifications and rental picture.' },
  { t: 'Verify', d: 'Before any money moves, the title, the paperwork and the property itself are checked end to end.' },
  { t: 'Acquire', d: 'Your share is allocated digitally through an SPV, and your fraction is recorded in your name.' },
  { t: 'Own', d: 'Follow your holding live on your dashboard, from valuation to documents.' },
  { t: 'Earn', d: 'Receive your share of net rental income on a regular schedule, subject to occupancy and costs.' },
  { t: 'Exit & Re-invest', d: 'When the time comes, take a planned exit or move your capital into the next opportunity.' },
];

const stageEls = [];
const dotsWrap = $('#stageDots');
stages.forEach((s, i) => {
  if (ring) {
    const angle = (-90 + i * 60) * Math.PI / 180;
    const x = 50 + 42 * Math.cos(angle);
    const y = 50 + 42 * Math.sin(angle);
    const btn = document.createElement('button');
    btn.className = 'stage';
    btn.style.left = x + '%';
    btn.style.top = y + '%';
    btn.innerHTML = '<span><b>0' + (i + 1) + '</b>' + s.t + '</span>';
    btn.setAttribute('aria-label', 'Stage ' + (i + 1) + ': ' + s.t);
    btn.addEventListener('click', () => selectStage(i));
    ring.appendChild(btn);
    stageEls.push(btn);
  }
  dotsWrap.appendChild(document.createElement('i'));
});

let curStage = 0;
function selectStage(i) {
  curStage = (i + stages.length) % stages.length;
  stageEls.forEach((el, j) => el.classList.toggle('on', j === curStage));
  lifecycle.setActive(curStage);
  $('#stageNum').textContent = '0' + (curStage + 1) + ' / 06';
  $('#stageTitle').textContent = stages[curStage].t;
  $('#stageText').textContent = stages[curStage].d;
  Array.from(dotsWrap.children).forEach((d, j) => d.classList.toggle('on', j <= curStage));
}
selectStage(0);

// ---------- Tabs ----------
$$('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    const group = btn.dataset.tab;
    const idx = btn.dataset.idx;
    $$(`.tab[data-tab="${group}"]`).forEach((b) => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
    $$(`[data-group="${group}"]`).forEach((p) => p.classList.toggle('on', p.dataset.idx === idx));
  });
});

// ---------- Fraction calculator ----------
const budget = $('#budget');
const range = $('#budgetRange');
const rate = $('#rate');
const out = $('#sqft');
const line = $('#formulaLine');
const caption = $('#fractionCaption');

const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const fixed2 = (n) => (Math.round(n * 100) / 100).toLocaleString('en-IN');

function calc() {
  const b = parseFloat(budget.value) || 0;
  const r = parseFloat(rate.value) || 0;
  if (r <= 0) {
    out.textContent = '–';
    line.textContent = 'Enter a valid property rate.';
    fraction.setFraction(0);
    caption.textContent = '';
    return;
  }
  const sq = b / r;
  out.textContent = fixed2(sq) + ' sq. ft.';
  line.textContent = inr(b) + ' ÷ ' + inr(r) + ' = ' + fixed2(sq) + ' sq. ft.';
  const shown = fraction.setFraction(sq);
  caption.textContent = shown + ' tile' + (shown === 1 ? '' : 's') +
    ' shown (1 tile = 1 sq. ft., capped at 200). Illustrative only.';
}
budget.addEventListener('input', () => {
  range.value = Math.min(500000, Math.max(5000, budget.value));
  calc();
});
range.addEventListener('input', () => {
  budget.value = range.value;
  calc();
});
rate.addEventListener('input', calc);
$$('#presets button').forEach((btn) => {
  btn.addEventListener('click', () => {
    budget.value = btn.dataset.v;
    range.value = btn.dataset.v;
    calc();
  });
});
calc();

// ---------- Portal sample bars (placeholder data) ----------
const bars = $('#bars');
if (bars) {
  const sample = [30, 44, 38, 52, 47, 60, 56, 66, 62, 71, 68, 78];
  const divs = sample.map(() => {
    const d = document.createElement('div');
    d.style.height = '6%';
    bars.appendChild(d);
    return d;
  });
  const barIO = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      divs.forEach((d, i) => setTimeout(() => { d.style.height = sample[i] + '%'; }, i * 60));
      barIO.disconnect();
    }
  }, { threshold: 0.3 });
  barIO.observe(bars);
}

// ---------- Keyboard navigation ----------
function isTyping(t) {
  return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
}

document.addEventListener('keydown', (e) => {
  if (isTyping(e.target)) return;

  // Left/right move through lifecycle stages when the detail panel is on screen
  const detail = $('#stageDetail');
  if (detail && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    const r = detail.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) {
      e.preventDefault();
      selectStage(curStage + (e.key === 'ArrowRight' ? 1 : -1));
      return;
    }
  }

  // Up/down/page keys jump between sections (presentation mode)
  if (!['PageDown', 'PageUp', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
  const sections = $$('section[id], footer');
  const y = window.scrollY + 5;
  let target = -1;
  if (e.key === 'PageDown' || e.key === 'ArrowDown') {
    target = sections.findIndex((s) => s.offsetTop > y);
  } else {
    sections.forEach((s, i) => { if (s.offsetTop < y - 5) target = i; });
    if (target < 0) target = 0;
  }
  if (target >= 0 && target < sections.length) {
    e.preventDefault();
    window.scrollTo({ top: sections[target].offsetTop, behavior: 'smooth' });
  }
});
