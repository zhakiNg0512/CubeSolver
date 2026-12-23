import { test, expect } from "vitest";
import { move, inverse, solved, validate } from "../src/core/state";
import { check, partial } from "../src/core/check";
import { decode } from "../src/ui/library";
import { detect } from "../src/core/detect";
import { combine } from "../src/core/reduction";
test("单棱翻转修正后通过", () => {
  const s = solved(3);
  [s[7], s[19]] = [s[19], s[7]];
  const fix = check(s, true).fix!;
  expect(fix).toHaveLength(2);
  const [a, b] = fix;
  [s[a], s[b]] = [s[b], s[a]];
  expect(() => validate(s)).not.toThrow();
});
test("不完整状态也能发现相对色", () => {
  const s = solved(3).fill(6);
  s[7] = 0;
  s[19] = 3;
  expect(partial(s)?.cells).toContain(7);
});
test("多层同向合并和逆转", () => {
  const s = solved(6);
  expect(combine(["R", "2R", "3R"])).toEqual(["3Rw"]);
  expect(move(s, "3Rw")).toEqual(move(move(move(s, "R"), "2R"), "3R"));
  expect(move(move(s, "3Rw"), inverse("3Rw"))).toEqual(s);
});
test("备份恢复和无效数据拒绝", () => {
  const x = {
    name: "测试",
    state: [...solved(4)],
    path: ["Rw"],
    index: 1,
    phases: [],
    colors: Array.from({ length: 7 }, (_, i) => "#00000" + i),
  };
  expect(decode(x).state).toEqual(move(solved(4), "Rw"));
  expect(() => decode({ ...x, index: 5 })).toThrow();
  expect(() => decode({ ...x, path: ["<b>"] })).toThrow();
});
test("识别单色背景上的面边界", () => {
  const data = new Uint8ClampedArray(100 * 100 * 4);
  for (let y = 20; y <= 80; y++)
    for (let x = 15; x <= 85; x++)
      data.set([255, 50, 0, 255], 4 * (y * 100 + x));
  expect(detect({ data, width: 100, height: 100 })).toEqual([
    [15, 20],
    [85, 20],
    [85, 80],
    [15, 80],
  ]);
});
