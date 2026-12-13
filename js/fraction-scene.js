// Fraction visual: a 20 x 10 tile field. Filled tiles show the illustrative
// sq. ft. from the calculator (1 tile = 1 sq. ft., capped at 200 tiles).
import * as THREE from 'three';

const COLS = 20;
const ROWS = 10;
const MAX = COLS * ROWS;

export function initFractionScene(container) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (err) {
    container.parentElement.classList.add('no-webgl');
    return { setFraction() {} };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 13, 15);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0x9fb4d6, 0.6));
  const light = new THREE.DirectionalLight(0xffe2b0, 1.3);
  light.position.set(6, 12, 8);
  scene.add(light);

  const geo = new THREE.BoxGeometry(0.8, 0.2, 0.8);
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x12264a, metalness: 0.5, roughness: 0.4 });
  const fillMat = new THREE.MeshStandardMaterial({
    color: 0xe3bd7a, emissive: 0x4d3812, metalness: 0.5, roughness: 0.3,
  });

  const base = new THREE.InstancedMesh(geo, baseMat, MAX);
  const fill = new THREE.InstancedMesh(geo, fillMat, MAX);
  scene.add(base);
  scene.add(fill);

  const m = new THREE.Matrix4();
  const hidden = new THREE.Matrix4().makeScale(0.0001, 0.0001, 0.0001);
  let i = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = (c - (COLS - 1) / 2) * 1.0;
      const z = (r - (ROWS - 1) / 2) * 1.0;
      m.makeTranslation(x, 0, z);
      base.setMatrixAt(i, m);
      fill.setMatrixAt(i, hidden);
      i++;
    }
  }
  base.instanceMatrix.needsUpdate = true;

  let shown = 0;
  let target = 0;
  let current = 0;

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(container);

  let visible = true;
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(container);

  function applyFill(n) {
    for (let k = 0; k < MAX; k++) {
      const row = Math.floor(k / COLS);
      const col = k % COLS;
      const idx = row * COLS + col;
      if (idx < n) {
        const x = (col - (COLS - 1) / 2);
        const z = (row - (ROWS - 1) / 2);
        m.makeTranslation(x, 0.25, z);
        fill.setMatrixAt(k, m);
      } else {
        fill.setMatrixAt(k, hidden);
      }
    }
    fill.instanceMatrix.needsUpdate = true;
  }

  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    // Ease the visible count toward the target for a smooth transition
    if (current !== target) {
      current += Math.sign(target - current) * Math.max(1, Math.abs(target - current) * 0.15);
      if (Math.abs(target - current) < 1) current = target;
      const n = Math.round(current);
      if (n !== shown) {
        shown = n;
        applyFill(shown);
      }
    }
    renderer.render(scene, camera);
  }
  frame();

  return {
    // sqft: illustrative sq. ft. Returns the number of tiles actually shown.
    setFraction(sqft) {
      target = Math.max(0, Math.min(MAX, Math.round(sqft)));
      return target;
    },
  };
}
