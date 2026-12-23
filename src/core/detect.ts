import { project, type Raster, type Point } from "./photo";
// Estimate the four extreme points of a central foreground against the border.
// Average tied extreme samples to reduce edge jitter.
export function detect({ width: w, height: h, data }: Raster) {
  const rgb = (x: number, y: number) =>
    data.subarray(
      (Math.floor(y) * w + Math.floor(x)) * 4,
      (Math.floor(y) * w + Math.floor(x)) * 4 + 3,
    );
  const border = [rgb(1, 1), rgb(w - 2, 1), rgb(1, h - 2), rgb(w - 2, h - 2)];
  const bg = [0, 1, 2].map(
    (k) => border.map((p) => p[k]).sort((a, b) => a - b)[1],
  );
  const signs = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ];
  const scores = signs.map(() => Infinity),
    q: Point[] = signs.map(() => [0, 0]);
  const step = Math.max(1, Math.floor(Math.min(w, h) / 190));
  for (let y = step; y < h - step; y += step)
    for (let x = step; x < w - step; x += step) {
      const v = rgb(x, y);
      if (Math.hypot(...bg.map((b, i) => b - v[i])) < 65 || Math.max(...v) < 45)
        continue;
      signs.forEach(([a, b], i) => {
        const score = a * x + b * y;
        if (score < scores[i]) {
          scores[i] = score;
          q[i] = [x, y];
        } else if (score === scores[i])
          q[i] = [(q[i][0] + x) / 2, (q[i][1] + y) / 2];
      });
    }
  try {
    project(q);
    const lengths = q.map(([x, y], i) =>
      Math.hypot(x - q[(i + 1) % 4][0], y - q[(i + 1) % 4][1]),
    );
    if (
      Math.min(...lengths) < Math.min(w, h) * 0.28 ||
      Math.max(...lengths) > Math.min(...lengths) * 2
    )
      return;
    return q;
  } catch {
    return;
  }
}
