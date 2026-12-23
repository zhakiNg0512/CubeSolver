import {
  solved,
  parse,
  faces,
  inverse,
  layout,
  move,
  order,
  parity,
  projection,
  simplify,
  Invalid,
  type State,
} from "./state";
const reverse = (p: string[]) => p.slice().reverse().map(inverse);
type Orbit = {
  cells: number[];
  partners: number[];
  layer: number;
  cycles: Map<number, string[]>;
};
const cache = new Map<number, Orbit[]>();
const key = (a: number, b: number, c: number) => (a * 24 + b) * 24 + c;

// An isolated three-cycle, conjugated by setup turns, generates every
// even permutation in its orbit. Index triples in the direction of travel.
function orbits(n: number) {
  const cached = cache.get(n);
  if (cached) return cached;
  const l = layout(n),
    ids = Uint8Array.from(l.keys());
  const generators = [...faces]
    .flatMap((f) =>
      Array.from(
        { length: Math.floor(n / 2) },
        (_, i) => (i ? String(i + 1) : "") + f,
      ),
    )
    .flatMap((m) => [m, inverse(m), m + "2"]);
  const destinations = generators.map((m) => move(ids, inverse(m)));
  const result: Orbit[] = [];
  function seed(seq: string[], layer = 0) {
    const dest = reverse(seq).reduce<State>(move, ids);
    const a = dest.findIndex((x, i) => x !== i);
    if (
      a < 0 ||
      result.some((o) => o.cells.includes(a) || o.partners.includes(a))
    )
      return;
    const cells = [a];
    for (const i of cells)
      for (const g of destinations) if (!cells.includes(g[i])) cells.push(g[i]);
    const partners = layer
      ? cells.map((i) =>
          l.findIndex((q, j) => i !== j && q.p.join() === l[i].p.join()),
        )
      : [];
    if (
      cells.length !== 24 ||
      dest.filter((x, i) => x !== i).length !== (layer ? 6 : 3)
    )
      throw Error("三循环构造失败");
    const maps = destinations.map((g) => cells.map((i) => cells.indexOf(g[i])));
    const cycles = new Map<number, string[]>();
    const queue: number[][] = [];
    function add(x: number, y: number, z: number, path: string[]) {
      if (cycles.has(key(x, y, z))) return;
      for (const k of [key(x, y, z), key(y, z, x), key(z, x, y)])
        cycles.set(k, path);
      queue.push([x, y, z]);
    }
    const b = cells.indexOf(dest[a]),
      c = cells.indexOf(dest[dest[a]]);
    add(0, b, c, seq);
    add(0, c, b, reverse(seq));
    // Include reflections as well as rotations, but only when all three pieces stay in this orbit.
    for (const x of [0, 1, 2])
      for (const y of [0, 1, 2]) {
        if (x === y) continue;
        const z = 3 - x - y;
        for (let signs = 0; signs < 8; signs++) {
          const mirror =
            ((x + 1) % 3 === y ? 0 : 1) ^
            ((signs & 1) ^ ((signs >> 1) & 1) ^ (signs >> 2));
          const rotated = seq.map((m) => {
            const { face, depth } = parse(m),
              axis = faces.indexOf(face);
            const f =
              faces[
                [x, y, z][axis % 3] +
                  3 * (Number(axis >= 3) ^ ((signs >> (axis % 3)) & 1))
              ];
            const r = m.replace(face, f);
            return mirror ? inverse(r) : r;
          });
          const map = reverse(rotated).reduce<State>(move, ids);
          const i = cells.findIndex((t) => map[t] !== t);
          if (i < 0) continue;
          const j = cells.indexOf(map[cells[i]]),
            k = cells.indexOf(map[map[cells[i]]]);
          if (j >= 0 && k >= 0) {
            add(i, j, k, rotated);
            add(i, k, j, reverse(rotated));
          }
        }
      }
    for (const [x, y, z] of queue) {
      const path = cycles.get(key(x, y, z))!;
      for (let j = 0; j < maps.length; j++) {
        const g = maps[j],
          u = g[x],
          v = g[y],
          w = g[z];
        if (!cycles.has(key(u, v, w)))
          add(
            u,
            v,
            w,
            simplify([inverse(generators[j]), ...path, generators[j]]),
          );
      }
    }
    if (cycles.size !== 24 * 23 * 22) throw Error("三循环表不完整");
    result.push({ cells, partners, layer, cycles });
  }
  for (let d = 2; d <= Math.floor(n / 2); d++) {
    const a = d + "R";
    for (const m of [
      "R",
      d + "L",
      ...(n === 6 && d === 2 ? ["3R", "3L"] : []),
    ]) {
      seed(
        [a, "U", m, "U'", inverse(a), "U", inverse(m), "U'"],
        m === "R" ? d : 0,
      );
    }
  }
  if (n === 5) {
    // Conjugation by the middle slice is equivalent to a cube rotation
    // plus the opposite four turns. Keep fixed centers in place throughout.
    const outer = ["R'", "2R'", "2L", "L"];
    seed(["2R", "U", ...outer, "F'", "2R'", "F", ...reverse(outer), "U'"]);
  }
  if (result.length !== ({ 4: 2, 5: 3, 6: 6 } as Record<number, number>)[n])
    throw Error("轨道缺失");
  cache.set(n, result);
  return result;
}

function assignment(o: Orbit, s: State, target: State) {
  const { cells, partners, layer } = o;
  const code = (v: State, i: number) =>
    v[cells[i]] * 6 + (layer ? v[partners[i]] : 0);
  const wanted = cells.map((_, i) => code(target, i)),
    perm = cells.map(() => -1);
  const free = new Set(cells.keys());
  for (const i of free)
    if (code(s, i) === wanted[i]) {
      perm[i] = i;
      free.delete(i);
    }
  for (let i = 0; i < 24; i++)
    if (perm[i] < 0) {
      const j = Array.from(free).find((x) => wanted[x] === code(s, i));
      if (j === undefined) {
        const bad = cells.flatMap((cell, k) =>
          code(s, k) === code(s, i)
            ? layer
              ? [cell, partners[k]]
              : [cell]
            : [],
        );
        throw new Invalid(
          layer
            ? "第 " + layer + " 层翼棱配色重复或方向错误，请核对同层棱块"
            : "同一组中心块的颜色数量错误，请检查标记位置",
          bad,
        );
      }
      perm[i] = j;
      free.delete(j);
    }
  // Indistinguishable centers allow either parity without changing color.
  if (!layer && parity(perm)) {
    const a = perm.findIndex((v, i) => v !== i),
      b = perm.findIndex((v, i) => i !== a && wanted[v] === wanted[perm[a]]);
    [perm[a], perm[b]] = [perm[b], perm[a]];
  }
  return perm;
}
// Reassign interchangeable centers while looking for short cycles that fix three colors at once.
function improve(o: Orbit, s: State, target: State, variant: number) {
  const v = s.slice(),
    path: string[] = [];
  const ids = o.cells.map((_, i) => (i + variant * 5) % 24);
  if (!o.layer)
    for (;;) {
      let best: number[] | undefined,
        cost = Infinity;
      const wrong = ids.filter((i) => v[o.cells[i]] !== target[o.cells[i]]);
      const fits = (i: number, j: number) =>
        v[o.cells[i]] === target[o.cells[j]];
      for (const i of wrong)
        for (const j of wrong)
          if (fits(i, j))
            for (const k of wrong) {
              if (k === i || !fits(j, k)) continue;
              const price =
                o.cycles.get(key(i, j, k))!.length - (fits(k, i) ? 8 : 0);
              if (price < cost) {
                cost = price;
                best = [i, j, k];
              }
            }
      if (!best) break;
      const [i, j, k] = best,
        [a, b, c] = best.map((t) => o.cells[t]);
      path.push(...o.cycles.get(key(i, j, k))!);
      [v[a], v[b], v[c]] = [v[c], v[a], v[b]];
    }
  return simplify([...path, ...arrange(assignment(o, v, target), o, ids)]);
}
function arrange(perm: number[], o: Orbit, ids?: number[]) {
  const path: string[] = [];
  for (;;) {
    let a = perm.findIndex((v, i) => i !== v);
    if (ids) {
      let cost = Infinity;
      for (const i of ids) {
        const j = perm[i],
          k = perm[j];
        if (i === k) continue;
        const seq = o.cycles.get(key(i, j, k))!;
        const price =
          seq.length - (path.length && inverse(seq[0]) === path.at(-1) ? 2 : 0);
        if (price < cost) {
          cost = price;
          a = i;
        }
      }
    }
    if (a < 0) return path;
    const b = perm[a],
      c =
        perm[b] === a
          ? perm.findIndex((v, i) => v !== i && i !== a && i !== b)
          : perm[b];
    if (c < 0) throw Error("特殊情况处理失败");
    path.push(...o.cycles.get(key(a, b, c))!);
    [perm[a], perm[b], perm[c]] = [perm[c], perm[a], perm[b]];
  }
}
export function combine(path: string[]) {
  const out: string[] = [];
  for (const m of simplify(path)) {
    const prev = out.at(-1);
    if (prev) {
      const a = parse(prev),
        b = parse(m);
      if (
        !b.wide &&
        a.face === b.face &&
        a.turn === b.turn &&
        ((a.depth === 1 && b.depth === 2) ||
          (!a.wide && a.depth === 2 && b.depth === 1) ||
          (a.wide && a.depth === 2 && b.depth === 3))
      ) {
        out.pop();
        out.push(
          (a.wide ? "3" : "") +
            a.face +
            "w" +
            (a.turn === 2 ? "2" : a.turn < 0 ? "'" : ""),
        );
        continue;
      }
    }
    out.push(m);
  }
  return simplify(out);
}
export function validateOrbits(s: State) {
  const n = order(s);
  if (n >= 4) for (const o of orbits(n)) assignment(o, s, solved(n));
}
export type Phase = { name: string; start: number };
// Search a small neighborhood first so a nearly solved cube does not
// require a full reduction. This only uses facelets, never scramble history.
const nearby = new Map<number, Map<string, string>>();
function shortSolution(s: State, n: number) {
  const encode = (s: State) => String.fromCharCode(...s);
  let end = nearby.get(n);
  if (!end) {
    end = new Map();
    for (const f of faces)
      for (let i = 1; i <= Math.floor(n / 2); i++)
        for (const suffix of ["", "2", "'"]) {
          const m = (i > 1 ? String(i) : "") + f + suffix;
          end.set(encode(move(solved(n), m)), inverse(m));
        }
    nearby.set(n, end);
  }
  const direct = end.get(encode(s));
  if (direct) return [direct];
  const options = Array.from(end.values());
  const first = options.map((m) => move(s, m));
  for (const [i, a] of first.entries()) {
    const last = end.get(encode(a));
    if (last) return [options[i], last];
  }
  for (const [i, a] of first.entries())
    for (const m of options) {
      const last = end.get(encode(move(a, m)));
      if (last) return [options[i], m, last];
    }
}
export function reduceCube(
  s: State,
  solve3: (small: State) => string[],
  phases: Phase[],
  shorter = false,
) {
  const n = order(s),
    quick = shortSolution(s, n);
  if (quick) {
    phases.push({ name: "直接还原", start: 0 });
    return quick;
  }
  const { small } = projection(s),
    groups = orbits(n);
  const target = Uint8Array.from(s, (_, i) => {
    const slot = (x: number) => (x === 0 ? 0 : x === n - 1 ? 2 : 1);
    return small[
      Math.floor(i / (n * n)) * 9 +
        slot(Math.floor(i / n) % n) * 3 +
        slot(i % n)
    ];
  });
  let path: string[] = [];
  function append(name: string, seq: string[]) {
    if (!seq.length) return;
    const merged = simplify([...path, ...seq]);
    let start = 0;
    while (start < path.length && path[start] === merged[start]) start++;
    while (phases.length && phases.at(-1)!.start >= start) phases.pop();
    if (start < merged.length) phases.push({ name, start });
    path = merged;
  }
  // A quarter slice toggles exactly one wing orbit. Correct all odd
  // permutations before sorting centers, covering both OLL and PLL cases.
  for (const o of groups)
    if (o.layer && parity(assignment(o, s, target))) {
      const t = o.layer + "R";
      s = move(s, t);
      append("特殊情况处理", [t]);
    }
  let center = 0;
  for (const o of groups.slice().sort((a, b) => a.layer - b.layer)) {
    let best = combine(arrange(assignment(o, s, target), o));
    for (let trial = 0; trial < (shorter ? 10 : 1); trial++) {
      const option = combine(improve(o, s, target, trial));
      if (option.length < best.length) best = option;
    }
    append(
      o.layer
        ? "配对棱块 · 第 " + o.layer + " 层"
        : "还原中心色块 · 第 " + ++center + " 组",
      best,
    );
  }
  append("按三阶步骤还原", solve3(small));
  return path;
}
