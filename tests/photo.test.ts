import { test, expect } from "vitest";
import {
  project,
  sample,
  classify,
  type RGB,
  type Point,
} from "../src/core/photo";
const palette = [
  "#ffda28",
  "#f2394c",
  "#2076fa",
  "#ffffff",
  "#ff8419",
  "#13bf77",
];
const rgb: RGB[] = [
  [240, 201, 36],
  [220, 32, 39],
  [15, 92, 205],
  [208, 210, 212],
  [246, 120, 16],
  [12, 165, 92],
];
for (const n of [2, 3, 4, 5, 6])
  test(n + " 阶照片采样排除边框、反光和曝光差异", () => {
    const size = n * 32,
      data = new Uint8ClampedArray(size * size * 4);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const id = (Math.floor(y / 32) * n + Math.floor(x / 32)) % 6;
        if (x % 32 > 3 && y % 32 > 3)
          data.set(
            x % 32 === 16
              ? [255, 255, 255]
              : rgb[id].map((v) => v * (0.7 + (0.3 * y) / size)),
            4 * (y * size + x),
          );
      }
    const samples = sample({ width: size, height: size, data }, n, [
      [0, 0],
      [size, 0],
      [size, size],
      [0, size],
    ]);
    expect(classify(samples, palette, new Map()).map((r) => r.id)).toEqual(
      samples.map((_, i) => i % 6),
    );
  });
test("透视四角和交叉保护", () => {
  const points: Point[] = [
    [12, 20],
    [114, 5],
    [98, 102],
    [4, 95],
  ];
  const at = project(points);
  points.forEach(([x, y], i) => {
    const [a, b] = at(+(i === 1 || i === 2), +(i >= 2));
    expect(a).toBeCloseTo(x);
    expect(b).toBeCloseTo(y);
  });
  expect(() => project([points[1], points[0], points[2], points[3]])).toThrow();
});
test("以本张照片的修正为参照", () => {
  const s: RGB[] = [[195, 57, 24], [193, 55, 25], rgb[1]];
  expect(
    classify(
      s,
      palette,
      new Map([
        [0, 4],
        [2, 1],
      ]),
    ).map((x) => x.id),
  ).toEqual([4, 4, 1]);
});
