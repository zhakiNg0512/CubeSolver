import { move, solved, validate, type State } from "./state";
const moves = [..."URF"].flatMap((f) => [f, f + "'", f + "2"]);
// BFS indexes the two independent coordinates and supplies admissible IDA* bounds.
function table(twist: boolean) {
  const effects = moves.map((m) => validate(move(solved(2), m)));
  const start = validate(solved(2));
  const root = twist ? start.ori : start.perm;
  const queue = [root],
    ids = new Map([[root.join(""), 0]]),
    distance = [0],
    next: number[][] = [];
  for (let i = 0; i < queue.length; i++) {
    next.push(
      effects.map(({ perm, ori }) => {
        const v = perm.map(
          (p, j) => (queue[i][p] + (twist ? ori[j] : 0)) % (twist ? 3 : 8),
        );
        const key = v.join("");
        if (!ids.has(key)) {
          ids.set(key, queue.length);
          queue.push(v);
          distance.push(distance[i] + 1);
        }
        return ids.get(key)!;
      }),
    );
  }
  return { ids, distance, next };
}
let P: ReturnType<typeof table>, O: typeof P;
export function solve2(s: State) {
  const { perm, ori } = validate(s);
  P ??= table(false);
  O ??= table(true);
  const a = P.ids.get(perm.join(""))!,
    b = O.ids.get(ori.join(""))!;
  const path: string[] = [];
  function search(p: number, o: number, left: number, last: number): boolean {
    if (!p && !o) return true;
    if (Math.max(P.distance[p], O.distance[o]) > left || !left) return false;
    for (let j = 0; j < 9; j++) {
      const face = Math.floor(j / 3);
      if (face === last) continue;
      path.push(moves[j]);
      if (search(P.next[p][j], O.next[o][j], left - 1, face)) return true;
      path.pop();
    }
    return false;
  }
  for (let depth = 0; depth <= 11; depth++)
    if (search(a, b, depth, -1)) return path;
  throw Error("未找到二阶解法");
}
