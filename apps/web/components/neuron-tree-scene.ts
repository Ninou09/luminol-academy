import {
  AmbientLight,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Coordinate = readonly [x: number, y: number, z: number];

// Three connected branches form the broad, brain-shaped crown of the archive tree.
const branches: readonly (readonly Coordinate[])[] = [
  [
    [0, -0.78, 0],
    [0.18, 0.02, 0],
    [-0.46, 0.68, 0.2],
    [-1.22, 0.93, 0],
    [-1.82, 0.71, -0.08],
  ],
  [
    [0, -0.78, 0],
    [-0.12, -0.18, 0.05],
    [0.02, 0.55, -0.22],
    [-0.22, 1.21, -0.17],
    [0.03, 1.68, 0.14],
  ],
  [
    [0, -0.78, 0],
    [-0.06, -0.02, 0.2],
    [0.58, 0.5, 0.08],
    [1.12, 0.97, 0.17],
    [1.83, 0.67, -0.06],
  ],
];
const turns = [-0.32, 0.04, 0.36] as const;
const pitches = [0.12, -0.02, 0.19] as const;
const blue = new Color('#214666');
const bronze = new Color('#97754e');
const litBronze = new Color('#e5c597');

export function createNeuronTreeScene(
  canvas: HTMLCanvasElement,
  onFirstFrame: () => void,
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

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 30);
  const sculpture = new Group();
  scene.add(sculpture, new AmbientLight('#c3d6e0', 1.65));
  const key = new DirectionalLight('#ffe3b6', 3.15);
  key.position.set(-4, 2.25, 3.6);
  const rim = new DirectionalLight('#81b4d7', 2.4);
  rim.position.set(3, 0, -2);
  scene.add(key, rim);
  camera.position.set(0, 0.04, 6.65);

  const nodeShape = new SphereGeometry(1, 7, 5);
  const stamp = new Object3D();
  const limbs = branches.map((points, group) => {
    const spine = new CatmullRomCurve3(
      points.map(([x, y, z]) => new Vector3(x, y, z)),
    );
    const fibres: TubeGeometry[] = [];
    const buds: Vector3[] = [];
    const addFibre = (curve: CatmullRomCurve3, radius: number) =>
      fibres.push(new TubeGeometry(curve, 17, radius, 4, false));

    for (let strand = 0; strand < 8; strand++) {
      const phase = (strand * Math.PI) / 4;
      addFibre(
        new CatmullRomCurve3([
          new Vector3(Math.sin(phase) * 0.46, -1.34, Math.cos(phase) * 0.46),
          new Vector3(Math.cos(phase) * 0.17, -0.7, Math.sin(phase) * 0.17),
          ...points
            .slice(1)
            .map(
              ([x, y, z], index) =>
                new Vector3(
                  x + Math.sin(phase + index) * 0.065,
                  y,
                  z + Math.cos(phase + index) * 0.12,
                ),
            ),
        ]),
        0.013,
      );
    }

    for (let index = 0; index < 19; index++) {
      const t = 0.42 + index / 37;
      const start = spine.getPoint(t);
      const phase = index * 2.4 + group;
      const spread = Math.sin(phase);
      const end = start
        .clone()
        .add(
          new Vector3(
            spread * (0.32 + (1 - t) * 0.9),
            Math.cos(phase * 0.53) * 0.54 + 0.14,
            Math.cos(phase) * 0.55,
          ),
        );
      end.y = Math.min(end.y, 1.85 - Math.abs(end.x) * 0.46);
      const arc = start
        .clone()
        .lerp(end, 0.57)
        .add(new Vector3(0, 0.16, 0.09));
      const twig = new CatmullRomCurve3([start, arc, end]);
      addFibre(twig, 0.0085);
      buds.push(end);
      for (const side of [-1, 1]) {
        const joint = twig.getPoint(side === -1 ? 0.49 : 0.73);
        const tip = joint
          .clone()
          .lerp(end, 0.7)
          .add(new Vector3(side * 0.19, side * 0.12, -side * 0.13));
        addFibre(
          new CatmullRomCurve3([
            joint,
            joint
              .clone()
              .lerp(tip, 0.5)
              .add(new Vector3(0, 0.1, 0.08)),
            tip,
          ]),
          0.0055,
        );
        buds.push(tip);
      }
    }

    const fibreMaterial = new MeshStandardMaterial({
      color: blue,
      metalness: 0.27,
      roughness: 0.76,
    });
    const nodeMaterial = new MeshStandardMaterial({
      color: bronze,
      metalness: 0.56,
      roughness: 0.54,
    });
    const geometry = mergeGeometries(fibres);
    fibres.forEach((fibre) => fibre.dispose());
    const nodes = new InstancedMesh(nodeShape, nodeMaterial, buds.length);
    buds.forEach((position, index) => {
      stamp.position.copy(position);
      stamp.scale.setScalar(index % 3 === 0 ? 0.029 : 0.017);
      stamp.updateMatrix();
      nodes.setMatrixAt(index, stamp.matrix);
    });
    sculpture.add(new Mesh(geometry, fibreMaterial), nodes);
    return { geometry, fibreMaterial, nodeMaterial };
  });

  // A low matte plinth leaves the root fibres visible and holds their silhouette.
  const baseShape = new SphereGeometry(0.55, 32, 16);
  const baseMaterial = new MeshStandardMaterial({
    color: '#183448',
    metalness: 0.33,
    roughness: 0.82,
  });
  const base = new Mesh(baseShape, baseMaterial);
  base.scale.set(1, 0.23, 1);
  base.position.y = -1.41;
  sculpture.add(base);

  let active = 0;
  let pointerX = 0;
  let pointerY = 0;
  let playing = false;
  let frame = 0;
  let previous = 0;
  const strengths = [1, 0, 0];
  const requestPaint = () => {
    if (playing && !frame) frame = requestAnimationFrame(render);
  };
  const resize = () => {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio || 1,
        1.5,
        1200 / Math.max(width, height),
      ),
    );
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = Math.max(6.25, 7.6 / camera.aspect);
    camera.updateProjectionMatrix();
    requestPaint();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  let hasPainted = false;
  function render(time: number) {
    frame = 0;
    if (time - previous < 30) {
      requestPaint();
      return;
    }
    previous = time;
    const yaw = (turns[active] ?? 0) + pointerX * 0.24 - sculpture.rotation.y;
    const pitch =
      (pitches[active] ?? 0.08) + pointerY * 0.12 - sculpture.rotation.x;
    sculpture.rotation.y += yaw * 0.12;
    sculpture.rotation.x += pitch * 0.12;
    let settled = Math.max(Math.abs(yaw), Math.abs(pitch)) < 0.001;
    limbs.forEach(({ fibreMaterial, nodeMaterial }, index) => {
      const value = strengths[index] ?? 0;
      const strength = value + ((index === active ? 1 : 0) - value) * 0.13;
      strengths[index] = strength;
      settled &&= Math.abs((index === active ? 1 : 0) - strength) < 0.003;
      fibreMaterial.color
        .copy(blue)
        .lerp(bronze, 0.55)
        .lerp(litBronze, strength * 0.85);
      fibreMaterial.emissive.copy(litBronze).multiplyScalar(strength * 0.16);
      nodeMaterial.color.copy(bronze).lerp(litBronze, strength);
      nodeMaterial.emissive
        .copy(litBronze)
        .multiplyScalar(0.04 + strength * 0.42);
    });
    renderer.render(scene, camera);
    if (!hasPainted) {
      hasPainted = true;
      onFirstFrame();
    }
    if (!settled) requestPaint();
  }

  const stop = () => {
    playing = false;
    cancelAnimationFrame(frame);
    frame = 0;
  };

  return {
    select(index: number) {
      active = index;
      requestPaint();
    },
    setPointer(x: number, y: number) {
      pointerX = x;
      pointerY = y;
      requestPaint();
    },
    start() {
      playing = true;
      requestPaint();
    },
    stop,
    destroy() {
      stop();
      observer.disconnect();
      limbs.forEach(({ geometry, fibreMaterial, nodeMaterial }) => {
        geometry.dispose();
        fibreMaterial.dispose();
        nodeMaterial.dispose();
      });
      nodeShape.dispose();
      baseShape.dispose();
      baseMaterial.dispose();
      renderer.dispose();
    },
  };
}

export type NeuronTreeScene = NonNullable<
  ReturnType<typeof createNeuronTreeScene>
>;
