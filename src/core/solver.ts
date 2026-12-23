import { reduceCube, type Phase } from "./reduction";
import Cube from "cubejs";
import { validate, faces, move, done, type State } from "./state";
import { solve2 } from "./solver2";
export const init = () => Cube.initSolver();
export function solve(s: State, phases: Phase[] = [], shorter = false) {
  validate(s);
  if (done(s)) return [];
  const result =
    s.length > 54
      ? reduceCube(s, solve, phases, shorter)
      : s.length === 24
        ? solve2(s)
        : Cube.fromString(Array.from(s, (x) => faces[x]).join(""))
            .solve()
            .trim()
            .split(/\s+/);
  if (!done(result.reduce<State>(move, s))) throw Error("解法回放校验失败");
  return result;
}
