// Hero background: a field of glossy towers on a glowing grid, with floating
// "fraction" tiles and gentle mouse parallax. Loads Three.js from the import map.
import * as THREE from 'three';

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function initHeroScene(container) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (err) {
    container.parentElement.classList.add('no-webgl');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x060b16, 18, 42);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 7, 19);
  camera.lookAt(2, 2.5, 0);

  scene.add(new THREE.AmbientLight(0x8fa6c8, 0.55));
  const key = new THREE.DirectionalLight(0xffe2b0, 1.4);
  key.position.set(8, 12, 9);
  scene.add(key);
  const rim = new THREE.PointLight(0x3b82f6, 2.2, 40);
  rim.position.set(-9, 5, -5);
  scene.add(rim);

  const world = new THREE.Group();
  scene.add(world);

  // Towers
  const rnd = seeded(7);
  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x10233f, metalness: 0.7, roughness: 0.28,
  });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xe3bd7a, transparent: true, opacity: 0.45 });
  const towers = [];
  for (let ix = -6; ix <= 6; ix++) {
    for (let iz = -4; iz <= 2; iz++) {
      const h = 0.8 + rnd() * rnd() * 7;
      const w = 0.9 + rnd() * 0.4;
      const geo = new THREE.BoxGeometry(w, h, w);
      const mesh = new THREE.Mesh(geo, towerMat);
      const x = ix * 1.5 + (rnd() - 0.5) * 0.3;
      const z = iz * 1.7 - 2;
      mesh.position.set(x, h / 2, z);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat);
      mesh.add(edges);
      world.add(mesh);
      towers.push({ mesh, baseH: h, phase: rnd() * Math.PI * 2 });
    }
  }

  // Glowing ground grid
  const grid = new THREE.GridHelper(60, 60, 0x2d6fd0, 0x163462);
  grid.material.transparent = true;
  grid.material.opacity = 0.35;
  grid.position.y = 0;
  scene.add(grid);

  // Floating fraction tiles
  const tileGeo = new THREE.BoxGeometry(0.7, 0.12, 0.7);
  const tileMat = new THREE.MeshStandardMaterial({
    color: 0xe3bd7a, emissive: 0x6b4d1a, metalness: 0.6, roughness: 0.3,
  });
  const tiles = [];
  for (let i = 0; i < 16; i++) {
    const t = new THREE.Mesh(tileGeo, tileMat);
    t.position.set((rnd() - 0.5) * 22, 3 + rnd() * 6, (rnd() - 0.5) * 8 + 1);
    t.rotation.set(rnd() * 0.5, rnd() * 3, rnd() * 0.5);
    world.add(t);
    tiles.push({ mesh: t, speed: 0.3 + rnd() * 0.5, offset: rnd() * 10, y0: t.position.y });
  }

  // Sizing
  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(container);

  // Mouse parallax
  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    target.x = (e.clientX / window.innerWidth - 0.5);
    target.y = (e.clientY / window.innerHeight - 0.5);
  }, { passive: true });

  // Render only while the hero is on screen
  let visible = true;
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
  }).observe(container);

  const clock = new THREE.Clock();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();

    current.x += (target.x - current.x) * 0.04;
    current.y += (target.y - current.y) * 0.04;
    camera.position.x = 0 + current.x * 3;
    camera.position.y = 7 - current.y * 2;
    camera.lookAt(2, 2.5, 0);

    if (!reduce) {
      world.rotation.y = Math.sin(t * 0.08) * 0.05;
      towers.forEach((tw) => {
        const pulse = 1 + Math.sin(t * 0.7 + tw.phase) * 0.03;
        tw.mesh.scale.y = pulse;
      });
      tiles.forEach((tile) => {
        tile.mesh.position.y = tile.y0 + Math.sin(t * tile.speed + tile.offset) * 0.6;
        tile.mesh.rotation.y += 0.004;
      });
    }
    renderer.render(scene, camera);
  }
  frame();
}
