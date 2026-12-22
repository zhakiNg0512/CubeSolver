import { test, expect } from "vitest";
import {
  validate,
  faces,
  move,
  done,
  solved,
  scramble,
  inverse,
  type State,
} from "../src/core/state";
import { init, solve } from "../src/core/solver";
for (const n of [2, 3]) {
  test(n + " 阶转动", () => {
    const s = scramble(n);
    for (const m of faces) {
      expect(move(move(s, m), inverse(m))).toEqual(s);
      expect([...m.repeat(4)].reduce<State>(move, s)).toEqual(s);
    }
  });
  test(
    n + " 阶随机打乱 100 次",
    () => {
      if (n === 3) {
        const t = performance.now();
        init();
        console.log("初始化 ms", performance.now() - t);
      }
      const times = [];
      for (let i = 0; i < 100; i++) {
        let s = scramble(n);
        while (done(s)) s = scramble(n);
        const t = performance.now(),
          path = solve(s);
        times.push(performance.now() - t);
        const result = path.reduce<State>(move, s);
        expect(done(result)).toBe(true);
        if (n === 3) expect(result).toEqual(solved(n));
      }
      console.log(
        n,
        "100/100 平均、最大 ms",
        times.reduce((a, b) => a + b) / 100,
        Math.max(...times),
      );
      if (n === 3) expect(Math.max(...times)).toBeLessThan(5000);
    },
    600000,
  );
}
test("非法输入", () => {
  for (const [ids, msg] of [
    [[5, 10], "翻转"],
    [[7, 19], "翻转"],
    [[10, 19], "奇偶"],
    [[8, 9, 20], "朝向"],
    [[4, 13], "中心"],
  ] as [number[], string][]) {
    const s = solved(3);
    ids.forEach((j, i) => (s[j] = solved(3)[ids[(i + 1) % ids.length]]));
    expect(() => validate(s)).toThrow(msg);
  }
  const s = solved(2);
  s[0] = 6;
  expect(() => validate(s)).toThrow("填完");
  s[0] = 1;
  expect(() => validate(s)).toThrow("过多");
});
