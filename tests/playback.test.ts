import { test, expect } from "vitest";
import { Playback } from "../src/ui/playback";
import { move, solved, type State } from "../src/core/state";
test("连续 5000 次操作与快照一致", () => {
  const p = new Playback(solved(3), [..."URFLBDURFLBD"]);
  for (let i = 0; i < 5000; i++) {
    if (i % 23 === 0) p.seek(i % 13);
    else if (i % 7 === 0) p.toggle();
    else if (i % 3 === 0) p.step(i % 2 ? 1 : -1);
    p.tick(0.4);
    expect(p.state).toEqual(
      p.path.slice(0, p.index).reduce<State>(move, solved(3)),
    );
  }
  p.seek(0);
  for (let i = 0; i < 20; i++) p.step(1);
  for (let i = 0; i < 50; i++) p.tick(0.5);
  expect(p.index).toBe(12);
});
