// Lifecycle ring: six glowing nodes on an orbit around a core.
// The active stage is highlighted in 3D; the DOM buttons handle clicks.
import * as THREE from 'three';

export function initLifecycleScene(container) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (err) {
    container.parentElement.classList.add('no-webgl');
    return { setActive() {} };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 11);

  scene.add(new THREE.AmbientLight(0x9fb4d6, 0.7));
  const key = new THREE.PointLight(0xffe2b0, 2.4, 40);
  key.position.set(4, 5, 8);
  scene.add(key);

  const group = new THREE.Group();
  scene.add(group);

  // Orbit ring
  const ringGeo = new THREE.TorusGeometry(4.2, 0.02, 8, 160);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x5aa0ff, transparent: true, opacity: 0.55 });
  group.add(new THREE.Mesh(ringGeo, ringMat));

  // Core
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.1, 1),
    new THREE.MeshStandardMaterial({ color: 0x10233f, metalness: 0.8, roughness: 0.25, flatShading: true })
  );
  const coreEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(core.geometry),
    new THREE.LineBasicMaterial({ color: 0xe3bd7a, transparent: true, opacity: 0.6 })
  );
  core.add(coreEdges);
  group.add(core);

  // Six nodes at the same angles as the DOM stage buttons (-90° + i·60°)
  const nodes = [];
  const nodeGeo = new THREE.SphereGeometry(0.42, 32, 32);
  for (let i = 0; i < 6; i++) {
    const a = (-90 + i * 60) * Math.PI / 180;
    const mat = new THREE.MeshStandardMaterial({
      color: 0x1b3a66, emissive: 0x0a1a33, metalness: 0.6, roughness: 0.3,
    });
    const m = new THREE.Mesh(nodeGeo, mat);
    m.position.set(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0);
    group.add(m);
    nodes.push({ mesh: m, mat, scale: 1, target: 1, angle: a });
  }

  let active = 0;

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

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = new THREE.Clock();

  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();

    if (!reduce) {
      core.rotation.y = t * 0.25;
      core.rotation.x = Math.sin(t * 0.3) * 0.2;
    }

    nodes.forEach((n, i) => {
      n.target = i === active ? 1.45 : 1;
      n.scale += (n.target - n.scale) * 0.12;
      n.mesh.scale.setScalar(n.scale);
      const on = i === active;
      n.mat.emissive.setHex(on ? 0x8a6a2e : 0x0a1a33);
      n.mat.color.setHex(on ? 0x3b5f99 : 0x1b3a66);
    });

    renderer.render(scene, camera);
  }
  frame();

  return {
    setActive(i) { active = i; },
  };
}
