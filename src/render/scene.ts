import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  axes,
  parse,
  faces,
  layout,
  order,
  dot,
  type State,
  type V,
} from "../core/state";
import type { Playback } from "../ui/playback";
export const colors = [
  "#ffda28",
  "#f2394c",
  "#2076fa",
  "#ffffff",
  "#ff8419",
  "#13bf77",
  "#abb6c6",
];
export function scene(host: HTMLElement, paint: (i: number) => void) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
  host.prepend(canvas);
  const world = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1, 0.1, 100);
  const controls = new OrbitControls(cam, canvas);
  controls.enablePan = false;
  controls.minDistance = 5;
  controls.maxDistance = 22;

  const group = new T.Group();
  world.add(group);
  const home = () => {
    cam.position.set(5, 4.5, 8);
    cam.position.setLength(10.8);
    controls.update();
    group.quaternion.identity();
    draw();
  };
  function draw() {
    renderer.render(world, cam);
  }
  controls.addEventListener("change", draw);
  const light = new T.DirectionalLight(0xffffff, 1.64);
  light.position.set(-4, 8, 6);
  world.add(light, new T.AmbientLight(0xffffff, 2.24));
  const body = new RoundedBoxGeometry(0.994, 0.994, 0.994, 3, 0.085);
  const tile = new RoundedBoxGeometry(0.902, 0.902, 0.19, 4, 0.092);
  tile.scale(1, 1, 0.245);
  const plastic = new T.MeshStandardMaterial({
    color: 0x172032,
    roughness: 0.52,
  });
  const inks = colors.map(
    (color) => new T.MeshStandardMaterial({ color, roughness: 0.47 }),
  );
  const error = new T.MeshBasicMaterial({ color: 0xff35cd });
  const items: { mesh: T.Mesh; p: V; base: T.Vector3; q: T.Quaternion }[] = [];
  const stickers: T.Mesh[] = [];
  let prev: State | undefined;
  function sync(s: State, bad: number[] = []) {
    prev = s;
    highlighted = undefined;
    const n = order(s);
    group.clear();
    items.length = 0;
    stickers.length = 0;
    group.scale.setScalar(3 / n);
    function add(mesh: T.Mesh, p: V) {
      group.add(mesh);
      items.push({
        mesh,
        p,
        base: mesh.position.clone(),
        q: mesh.quaternion.clone(),
      });
    }
    const used = new Set<string>();
    layout(n).forEach(({ p, d }, i) => {
      const base = new T.Vector3(...p).multiplyScalar(0.5);
      if (!used.has(p.join())) {
        const b = new T.Mesh(body, plastic);
        b.position.copy(base);
        add(b, p);
        used.add(p.join());
      }
      const t = new T.Mesh(tile, bad.includes(i) ? error : inks[s[i]]);
      t.position.copy(base).addScaledVector(new T.Vector3(...d), 0.502);
      t.quaternion.setFromUnitVectors(
        new T.Vector3(0, 0, 1),
        new T.Vector3(...d),
      );
      stickers.push(t);
      add(t, p);
    });
    draw();
  }

  const dim = inks.map((m) => {
    const copy = m.clone();
    copy.color.multiplyScalar(0.32);
    return copy;
  });
  let highlighted: string | undefined;
  function focus(token?: string) {
    if (token === highlighted) return;
    highlighted = token;
    if (!prev) return;
    const n = order(prev),
      l = layout(n),
      spec = token ? parse(token) : null;
    stickers.forEach((m, i) => {
      if (m.material === error) return;
      const muted =
        spec &&
        (spec.wide
          ? dot(l[i].p, axes[faces.indexOf(spec.face)]) < n + 1 - 2 * spec.depth
          : dot(l[i].p, axes[faces.indexOf(spec.face)]) !==
            n + 1 - 2 * spec.depth);
      m.material = (muted ? dim : inks)[prev![i]];
    });
    draw();
  }
  function frame(p: Playback) {
    if (prev !== p.state) sync(p.state);
    if (!p.active) return;
    const { token, progress: t } = p.active;
    const { face, turn, depth, wide } = parse(token);
    const d = axes[faces.indexOf(face)];
    const q = new T.Quaternion().setFromAxisAngle(
      new T.Vector3(...d),
      (-Math.PI / 2) * turn * t * t * (3 - 2 * t),
    );
    for (const { mesh, p: point, base, q: initial } of items) {
      mesh.position.copy(base);
      mesh.quaternion.copy(initial);
      if (
        wide
          ? dot(point, d) >= order(p.state) + 1 - 2 * depth
          : dot(point, d) === order(p.state) + 1 - 2 * depth
      ) {
        mesh.position.applyQuaternion(q);
        mesh.quaternion.premultiply(q);
      }
    }
    draw();
  }
  const ray = new T.Raycaster();
  let start: PointerEvent | undefined;
  canvas.addEventListener("pointerdown", (e) => {
    start = e.isPrimary ? e : undefined;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (
      start &&
      Math.hypot(start.clientX - e.clientX, start.clientY - e.clientY) > 5
    )
      start = undefined;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!start || e.pointerId !== start.pointerId || e.button !== 0) return;
    start = undefined;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - r.left)) / r.width - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      ),
      cam,
    );
    const hit = ray.intersectObjects(group.children, false)[0];
    if (hit) {
      const i = stickers.indexOf(hit.object as T.Mesh);
      if (i >= 0) paint(i);
    }
  });
  let maxRatio = 2;
  new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, maxRatio));
    renderer.setSize(w, h);
    cam.aspect = w / h;
    cam.fov = (360 / Math.PI) * Math.atan(0.301 / Math.min(1, cam.aspect));
    cam.updateProjectionMatrix();
    draw();
  }).observe(host);
  home();
  return {
    look: (f: number) => {
      cam.position.set(...axes[f]).multiplyScalar(10.8);
      cam.position.z += f === 0 ? 0.02 : f === 3 ? -0.02 : 0;
      controls.update();
      draw();
    },
    lock: (locked: boolean) => {
      controls.enableRotate = !locked;
    },
    quality: (low: boolean) => {
      maxRatio = low ? 1 : 2;
      renderer.setPixelRatio(Math.min(devicePixelRatio, maxRatio));
      draw();
    },
    focus,
    recolor: () =>
      inks.forEach((m, i) => {
        m.color.set(colors[i]);
        dim[i].color.copy(m.color).multiplyScalar(0.32);
      }),
    sync,
    frame,
    home,
    zoom: (factor: number) => {
      cam.position.multiplyScalar(factor);
      controls.update();
      draw();
    },
  };
}
