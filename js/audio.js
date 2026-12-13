// Background ambience: plays continuously from page load and loops.
// Browsers may refuse sound until the visitor has interacted with the page.
// If autoplay is refused, the music starts on the first tap, click, key press
// or wheel. The speaker button mutes and unmutes, and the choice is remembered.

const TRACK = 'assets/audio/ambient.mp3';
const TARGET_VOLUME = 0.15;   // low, background level
const FADE_MS = 2500;
const STORAGE_KEY = 'eshwara-sound';

const btn = document.getElementById('soundToggle');
if (btn) {
  const audio = new Audio(TRACK);
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = 0;

  let fadeTimer = null;
  let playing = false;
  let muted = false;   // true only when the visitor has pressed mute

  try { muted = localStorage.getItem(STORAGE_KEY) === 'off'; } catch (err) { /* storage blocked */ }

  function remember(value) {
    try { localStorage.setItem(STORAGE_KEY, value); } catch (err) { /* storage blocked */ }
  }

  function setState(on) {
    playing = on;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-label', on ? 'Mute background music' : 'Play background music');
    btn.title = on ? 'Mute background music' : 'Play background music';
  }

  // Smoothly move volume to a target, then run onDone
  function fadeTo(target, onDone) {
    clearInterval(fadeTimer);
    const steps = 40;
    const stepMs = FADE_MS / steps;
    const start = audio.volume;
    let i = 0;
    fadeTimer = setInterval(() => {
      i++;
      const k = i / steps;
      audio.volume = Math.max(0, Math.min(1, start + (target - start) * k));
      if (i >= steps) {
        clearInterval(fadeTimer);
        if (onDone) onDone();
      }
    }, stepMs);
  }

  async function start() {
    try {
      await audio.play();
      setState(true);
      fadeTo(TARGET_VOLUME);
      return true;
    } catch (err) {
      setState(false);   // blocked until a user gesture, or file unavailable
      return false;
    }
  }

  function stop() {
    fadeTo(0, () => { audio.pause(); });
    setState(false);
  }

  btn.addEventListener('click', () => {
    if (playing) {
      muted = true; remember('off'); stop();
    } else {
      muted = false; remember('on'); start();
    }
  });

  // If autoplay is refused, start on the first real interaction (not the speaker button itself)
  function armGesture() {
    const events = ['pointerdown', 'keydown', 'touchstart', 'wheel'];
    const onGesture = (e) => {
      if (e.target && e.target.closest && e.target.closest('#soundToggle')) return;
      if (muted || playing) return;
      start().then((ok) => { if (ok) events.forEach((ev) => window.removeEventListener(ev, onGesture)); });
    };
    events.forEach((ev) => window.addEventListener(ev, onGesture, { passive: true }));
  }

  setState(false);
  if (!muted) {
    start().then((ok) => { if (!ok) armGesture(); });
  } else {
    armGesture();   // respect the mute, but keep the button ready
  }
}
