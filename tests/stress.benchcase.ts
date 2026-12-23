import { test, expect } from "vitest";
import { solve, init } from "../src/core/solver";
import { move, scramble, done, type State } from "../src/core/state";
test("二至六阶各 1000 次", () => {
  init();
  let seed = 716;
  const random = Math.random;
  try {
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let n = 2; n <= 6; n++) {
      let sum = 0,
        max = 0;
      for (let i = 0; i < 1000; i++) {
        const s = scramble(n),
          path = solve(s, [], true);
        expect(done(path.reduce<State>(move, s))).toBe(true);
        sum += path.length;
        max = Math.max(path.length, max);
      }
      console.log(n, 1000, sum / 1000, max);
    }
  } finally {
    Math.random = random;
  }
}, 1800000);
