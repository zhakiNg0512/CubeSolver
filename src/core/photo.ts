export type Point = [number, number];
export type RGB = [number, number, number];
export type Raster = { width: number; height: number; data: Uint8ClampedArray };
export function project(q: Point[]) {
  const [[x, y], [r, t], [b, c], [l, d]] = q;
  const dx = r - b,
    dy = t - c,
    ex = l - b,
    ey = d - c,
    k = x - r + b - l,
    h = y - t + c - d;
  for (let i = 0; i < 4; i++) {
    const [a, b] = q[i],
      [c, d] = q[(i + 1) % 4],
      [e, f] = q[(i + 2) % 4];
    if ((c - a) * (f - b) - (d - b) * (e - a) < 36)
      throw Error("请按左上、右上、右下、左下的顺序对齐四角");
  }
  const det = dx * ey - ex * dy,
    g = (k * ey - ex * h) / det,
    j = (dx * h - k * dy) / det;
  return (u: number, v: number): Point => {
    const w = 1 + g * u + j * v;
    return [
      (x + ((1 + g) * r - x) * u + ((1 + j) * l - x) * v) / w,
      (y + ((1 + g) * t - y) * u + ((1 + j) * d - y) * v) / w,
    ];
  };
}
export function sample(image: Raster, n: number, q: Point[]) {
  const at = project(q);
  return Array.from({ length: n * n }, (_, i) => {
    const channels: number[][] = [[], [], []];
    for (let a = -4; a <= 4; a++)
      for (let b = -4; b <= 4; b++) {
        const [x, y] = at(
          ((i % n) + 0.5 + a * 0.05) / n,
          (Math.floor(i / n) + 0.5 + b * 0.05) / n,
        );
        const offset =
          4 *
          (Math.min(image.height - 1, Math.floor(y)) * image.width +
            Math.min(image.width - 1, Math.floor(x)));
        channels.forEach((c, k) => c.push(image.data[offset + k]));
      }
    return channels.map((c) => c.sort((a, b) => a - b)[40]) as RGB;
  });
}
// Chromaticity isolates hue from exposure. Retain some brightness for custom dark stickers.
function feature(rgb: RGB) {
  const top = Math.max(...rgb, 20);
  return [...rgb.map((x) => x / top), top / 510];
}
function difference(a: RGB, b: RGB) {
  const f = feature(b);
  return Math.hypot(...feature(a).map((x, i) => x - f[i]));
}
export function classify(
  samples: RGB[],
  palette: string[],
  labels: Map<number, number>,
) {
  const base = palette
    .slice(0, 6)
    .map((s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as RGB);
  let centers = base;
  const rank = (sample: RGB) =>
    centers
      .map((c, i) => ({ i, d: difference(c, sample) }))
      .sort((a, b) => a.d - b.d);
  // Learn from the current photo. Explicit corrections take priority over inferred samples.
  for (let pass = 0; pass < 4; pass++) {
    const groups = base.map(() => [] as RGB[]),
      anchors = base.map(() => [] as RGB[]);
    samples.forEach((s, i) => {
      const id = labels.get(i);
      if (id !== undefined) anchors[id].push(s);
      else groups[rank(s)[0].i].push(s);
    });
    centers = base.map((ref, i) => {
      const group = anchors[i].length ? anchors[i] : groups[i];
      if (!group.length) return ref;
      return ref.map(
        (_, j) => group.reduce((t, c) => t + c[j], 0) / group.length,
      ) as RGB;
    });
  }
  return samples.map((s, i) => {
    const [a, b] = rank(s);
    return {
      id: labels.get(i) ?? a.i,
      confidence: Math.round(
        100 *
          Math.min(1, Math.max(0, (b.d - a.d) / (b.d + 0.01))) *
          Math.min(1, Math.max(...s) / 75),
      ),
      uncertain:
        !labels.has(i) &&
        (b.d - a.d < 0.14 ||
          a.d > 0.32 ||
          Math.max(...s) < 50 ||
          difference(s, base[a.i]) > 0.48),
    };
  });
}
