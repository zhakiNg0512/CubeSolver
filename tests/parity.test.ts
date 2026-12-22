import { test, expect, beforeAll } from "vitest";
import { solve, init } from "../src/core/solver";
import { solved, move, type State } from "../src/core/state";
beforeAll(() => {
  init();
}, 30000);
function swap(s: State, i: number, j: number) {
  [s[i], s[j]] = [s[j], s[i]];
}
for (const n of [4, 5, 6]) {
  const uf = (x: number) => n * (n - 1) + x,
    f = (x: number) => 2 * n * n + x,
    b = (x: number) => 5 * n * n + n - 1 - x;
  test(n + " 阶单组翼棱翻转", () => {
    const s = solved(n);
    for (const x of [1, n - 2]) swap(s, uf(x), f(x));
    expect(solve(s).reduce<State>(move, s)).toEqual(solved(n));
  });
  test(n + " 阶两组翼棱互换", () => {
    const s = solved(n);
    for (const x of [1, n - 2]) swap(s, f(x), b(x));
    expect(solve(s).reduce<State>(move, s)).toEqual(solved(n));
  });
  test(n + " 阶非法翼棱", () => {
    const s = solved(n);
    swap(s, uf(1), f(1));
    expect(() => solve(s)).toThrow("翼棱");
  });
  test(n + " 阶短解", () => {
    const s = ["2R", "U", "2F2"].reduce<State>(move, solved(n));
    expect(solve(s).length).toBeLessThanOrEqual(3);
  });
}
test("六阶中心跨轨道错误", () => {
  const s = solved(6);
  swap(s, 7, 36 + 14);
  expect(() => solve(s)).toThrow("中心块");
});
