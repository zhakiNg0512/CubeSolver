import { test, expect, beforeAll } from "vitest";
import { solve, init } from "../src/core/solver";
import {
  solved,
  move,
  scramble,
  simplify,
  type State,
} from "../src/core/state";
beforeAll(() => {
  init();
}, 30000);
for (const n of [4, 5, 6])
  test(
    n + " 阶随机与独立奇偶状态",
    () => {
      let max = 0,
        sum = 0;
      const verify = (s: State) => {
        const path = solve(s);
        expect(path.reduce<State>(move, s)).toEqual(solved(n));
        expect(simplify(path)).toEqual(path);
        return path.length;
      };
      verify(move(solved(n), "2R"));
      if (n === 6) verify(move(solved(n), "3L"));
      for (let i = 0; i < 100; i++) {
        const k = verify(scramble(n));
        sum += k;
        max = Math.max(k, max);
      }
      console.log(n, "100/100 平均步数、最长", sum / 100, max);
    },
    180000,
  );
test("内层合并", () =>
  expect(simplify(["2R", "3U", "3U'", "2R", "L2", "L2"])).toEqual(["2R2"]));
