import {
  ACESFilmicToneMapping,
  AmbientLight,
  CatmullRomCurve3,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';

const strands = [
  [
    [-2.55, -0.74, 0],
    [-1.85, -0.42, 0.12],
    [-0.95, 0.35, 0.22],
    [-0.24, 1.52, 0.04],
    [0.8, 1.6, -0.57],
    [1.68, 0.78, -0.5],
    [1.42, 0.17, 0.06],
    [0.46, 0.25, 0.44],
    [1.45, 0.97, 0.22],
    [2.65, 1.26, -0.4],
  ],
  [
    [-2.55, -0.58, 0.12],
    [-1.8, -0.32, -0.22],
    [-0.72, 0.45, -0.5],
    [0.45, 0.78, -0.39],
    [1.45, 0.56, 0.3],
    [1.5, -0.29, 0.58],
    [0.52, -0.64, 0.27],
    [0.13, -0.28, -0.32],
    [1.38, 0.16, -0.05],
    [2.62, 0.22, 0.11],
  ],
  [
    [-2.55, -0.48, -0.12],
    [-1.8, -0.21, 0.1],
    [-0.81, 0.18, 0.49],
    [0.28, -0.24, 0.54],
    [0.99, -1.05, 0.15],
    [0.13, -1.48, -0.47],
    [-0.64, -0.94, -0.51],
    [0.26, -0.63, -0.1],
    [1.47, -0.91, 0.44],
    [2.57, -1.27, 0.25],
  ],
] as const;

export function createAcademySculpture(
  canvas: HTMLCanvasElement,
  mirrored: boolean,
) {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
  } catch {
    return null;
  }

  renderer.setClearColor(0, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.23;
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 30);
  const sculpture = new Group();
  sculpture.scale.x = mirrored ? -1 : 1;
  scene.add(sculpture, new AmbientLight('#d6dfe8', 1.35));
  const key = new DirectionalLight('#fff0d3', 3.8);
  key.position.set(-3, 5, 6);
  const rim = new DirectionalLight('#acc6e8', 2.45);
  rim.position.set(1, -3, -4);
  scene.add(key, rim);
  const palettes = ['#d3b88a', '#b8c5c6', '#987653'];
  const curves: CatmullRomCurve3[] = [];
  const meshes: Array<
    Mesh<
      TubeGeometry | SphereGeometry,
      MeshStandardMaterial | MeshBasicMaterial
    >
  > = [];
  const brass = new MeshStandardMaterial({
    color: '#b28c52',
    metalness: 0.56,
    roughness: 0.45,
  });
  const nodeShape = new SphereGeometry(1, 14, 10);

  for (const [bundle, knots] of strands.entries()) {
    const thread = new MeshStandardMaterial({
      color: palettes[bundle],
      metalness: 0.38,
      roughness: 0.45,
    });
    for (let fiber = 0; fiber < 12; fiber += 1) {
      const phase = (fiber * Math.PI * 2) / 12;
      const curve = new CatmullRomCurve3(
        knots.map(([x, y, z], i) => {
          const flare = i === 9 ? 0.25 : 0.08 + 0.07 * Math.sin(i * 0.68) ** 2;
          return new Vector3(
            x + Math.cos(phase + i * 0.39) * flare * 0.65,
            y + Math.sin(phase + i * 0.56) * flare,
            z + Math.cos(phase + i * 0.56) * flare * 1.25,
          );
        }),
      );
      if (fiber === 0) curves.push(curve);
      const strand = new Mesh(
        new TubeGeometry(curve, 116, fiber % 4 === 0 ? 0.018 : 0.012, 5, false),
        thread,
      );
      meshes.push(strand);
      sculpture.add(strand);
    }
    for (const t of [0.19, 0.46, 0.73]) {
      const node = new Mesh(nodeShape, brass);
      node.scale.setScalar(t === 0.19 ? 0.065 : 0.075);
      curves[bundle]!.getPointAt(t, node.position);
      meshes.push(node);
      sculpture.add(node);
    }
  }

  const impulse = new Mesh(
    nodeShape,
    new MeshBasicMaterial({ color: '#ffe2a2', transparent: true }),
  );
  meshes.push(impulse);
  sculpture.add(impulse);
  const target = new Vector3();
  let active = false;
  let frame = 0;
  let lastFrame = -Infinity;
  let progress = 0;

  function render(now: number) {
    if (!active) return;
    frame = requestAnimationFrame(render);
    if (now - lastFrame < 1000 / 32) return;
    lastFrame = now;
    const t = now / 1000;
    sculpture.rotation.y += (target.x * 0.21 - sculpture.rotation.y) * 0.07;
    sculpture.rotation.x += (target.y * 0.14 - sculpture.rotation.x) * 0.07;
    const phase = (t / 5.2) % 1;
    const travel = Math.min(1, phase / 0.62);
    curves[Math.floor(t / 5.2) % curves.length]?.getPointAt(
      travel,
      impulse.position,
    );
    const strength = phase < 0.62 ? Math.sin(Math.PI * travel) : 0;
    impulse.scale.setScalar(0.055 + strength * 0.03);
    impulse.material.opacity = strength;
    const framing = Math.max(7.8, 10.1 / camera.aspect);
    camera.position.set(0, 0.22, framing - 0.58 * progress);
    camera.lookAt(0, 0.11, 0);
    renderer.render(scene, camera);
  }

  const size = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(size);
  observer.observe(canvas);
  size();

  return {
    setProgress(value: number) {
      progress = value;
    },
    setPointer(x: number, y: number) {
      target.set(x, y, 0);
    },
    start() {
      if (active) return;
      active = true;
      frame = requestAnimationFrame(render);
    },
    stop() {
      active = false;
      cancelAnimationFrame(frame);
    },
    destroy() {
      active = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (const geometry of new Set(meshes.map((mesh) => mesh.geometry)))
        geometry.dispose();
      for (const material of new Set(meshes.map((mesh) => mesh.material)))
        material.dispose();
      renderer.dispose();
    },
  };
}
