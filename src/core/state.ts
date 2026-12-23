export const faces = "URFDLB";
export const names = ["黄", "红", "蓝", "白", "橙", "绿", "未填"];
export type V = [number, number, number];
export const axes: V[] = [
  [0, 1, 0],
  [1, 0, 0],
  [0, 0, 1],
  [0, -1, 0],
  [-1, 0, 0],
  [0, 0, -1],
];
export type State = Uint8Array;
export const solved = (n: number) =>
  Uint8Array.from({ length: 6 * n * n }, (_, i) => Math.floor(i / (n * n)));
export const order = (s: State) => Math.sqrt(s.length / 6);
export const done = (s: State) =>
  s.every((x, i) => x < 6 && x === s[i - (i % (s.length / 6))]);
export function layout(n: number) {
  const m = n - 1;
  return Array.from(solved(n), (f, i) => {
    const a = (i % n) * 2 - m,
      b = m - (Math.floor(i / n) % n) * 2;
    const p: V = (
      [
        [a, m, -b],
        [m, b, -a],
        [a, b, m],
        [a, -m, b],
        [-m, b, a],
        [-a, b, -m],
      ] as V[]
    )[f];
    return { p, d: axes[f] };
  });
}
export const dot = (a: V, b: V) => a.reduce((t, x, i) => t + x * b[i], 0);
const cache = new Map<string, number[]>();
export function parse(token: string) {
  const m = /^([23]?)([URFDLB])(w?)(['2]?)$/.exec(token);
  if (!m) throw Error("转动记号错误");
  return {
    depth: Number(m[1] || (m[3] ? 2 : 1)),
    wide: !!m[3],
    face: m[2],
    turn: m[4] === "2" ? 2 : m[4] ? -1 : 1,
  };
}
export function move(s: State, token: string): State {
  const n = order(s),
    k = n + token;
  if (!cache.has(k)) {
    const { face, depth, turn, wide } = parse(token);
    if (depth > Math.floor(n / 2)) throw Error("层数错误");
    const l = layout(n),
      axis = axes[faces.indexOf(face)];
    function rot(v: V) {
      for (let j = 0; j < (turn === -1 ? 3 : turn); j++) {
        const [x, y, z] = v,
          [a, b, c] = axis,
          t = dot(v, axis);
        v = [
          a * t + y * c - z * b,
          b * t + z * a - x * c,
          c * t + x * b - y * a,
        ];
      }
      return v;
    }
    cache.set(
      k,
      l.map(({ p, d }, i) =>
        (
          wide
            ? dot(p, axis) < n + 1 - 2 * depth
            : dot(p, axis) !== n + 1 - 2 * depth
        )
          ? i
          : l.findIndex(
              (q) =>
                dot(q.d, rot(d)) === 1 && q.p.toString() === rot(p).toString(),
            ),
      ),
    );
  }
  const out = s.slice();
  cache.get(k)!.forEach((j, i) => (out[j] = s[i]));
  return out;
}
export const inverse = (m: string) =>
  m.endsWith("2") ? m : m.endsWith("'") ? m.slice(0, -1) : m + "'";
export function scramble(n: number) {
  let s: State = solved(n),
    last = "";
  for (let i = 0; i < (n === 2 ? 16 : n === 3 ? 25 : n * 12); i++) {
    let f: string;
    do {
      f = faces[Math.floor(Math.random() * 6)];
    } while (f === last);
    const depth = 1 + Math.floor(Math.random() * Math.floor(n / 2));
    s = move(
      s,
      (depth > 1 ? String(depth) : "") +
        f +
        ["", "'", "2"][Math.floor(Math.random() * 3)],
    );
    last = f;
  }
  return s;
}
// Ordered sticker triples follow the URFDLB corner orientation convention.
const corners = ["URF", "UFL", "ULB", "UBR", "DFR", "DLF", "DBL", "DRB"];
const edges = [
  "UR",
  "UF",
  "UL",
  "UB",
  "DR",
  "DF",
  "DL",
  "DB",
  "FR",
  "FL",
  "BL",
  "BR",
];
function groups(n: number, labels: string[]) {
  const l = layout(n);
  return labels.map((label) => {
    const vectors = [...label].map((f) => axes[faces.indexOf(f)]);
    return vectors.map((v) =>
      l.findIndex(
        ({ p, d }) =>
          d === v &&
          p.every(
            (x, i) => x === (n - 1) * vectors.reduce((t, u) => t + u[i], 0),
          ),
      ),
    );
  });
}
const C2 = groups(2, corners),
  C3 = groups(3, corners),
  E = groups(3, edges);
export class Invalid extends Error {
  constructor(
    message: string,
    public cells: number[] = [],
  ) {
    super(message);
  }
}
function pieces(s: State, g: number[][], labels: string[]) {
  const perm: number[] = [],
    ori: number[] = [],
    kind = g === E ? "棱" : "角";
  for (const cells of g) {
    const str = cells.map((i) => faces[s[i]]).join("");
    const id = labels.findIndex((l) => (l + l).includes(str));
    if (id < 0)
      throw new Invalid(kind + "块颜色或顺序错误，请检查相邻贴纸", cells);
    if (perm.includes(id))
      throw new Invalid("出现重复的" + kind + "块", [
        ...cells,
        ...g[perm.indexOf(id)],
      ]);
    perm.push(id);
    ori.push(str.indexOf(labels[id][0]));
  }
  if (ori.reduce((a, b) => a + b, 0) % g[0].length)
    throw new Invalid(
      kind + "块朝向不合法，请检查是否有单个" + kind + "块翻转或扭转",
      g.flatMap((a, i) => (ori[i] ? a : [])),
    );
  return { perm, ori };
}
export function parity(p: number[]) {
  return (
    p.reduce((a, x, i) => a + p.slice(i + 1).filter((y) => y < x).length, 0) % 2
  );
}
export function validate(s: State) {
  if (![24, 54, 96, 150, 216].includes(s.length))
    throw new Invalid("贴纸数量错误");
  const n = order(s),
    idx = (f: number) => Array.from(s.keys()).filter((i) => s[i] === f);
  if (s.some((x) => x >= 6)) throw new Invalid("请先填完所有灰色贴纸", idx(6));
  for (let i = 0; i < 6; i++) {
    if (idx(i).length > n * n) throw new Invalid(names[i] + "色过多", idx(i));
    if (n % 2 && s[i * n * n + Math.floor((n * n) / 2)] !== i)
      throw new Invalid("中心颜色不正确", [
        i * n * n + Math.floor((n * n) / 2),
      ]);
  }
  if (n > 3) return projection(s).corners;
  if (n === 2) {
    pieces(s, C2, corners);
    // Relabel colors so the actual DBL corner stays fixed under U/R/F.
    const map: number[] = [];
    C2[6].forEach((i, j) => {
      const f = [3, 5, 4][j];
      map[s[i]] = f;
      map[(s[i] + 3) % 6] = (f + 3) % 6;
    });
    return pieces(
      s.map((x) => map[x]),
      C2,
      corners,
    );
  }
  const c = pieces(s, C3, corners),
    e = pieces(s, E, edges);
  if (parity(c.perm) !== parity(e.perm))
    throw new Invalid("角块与棱块排列奇偶性不一致，请检查是否交换了两块");
  return c;
}

export function projection(s: State) {
  const n = order(s),
    map = Array.from(
      solved(3),
      (f, i) =>
        f * n * n +
        [0, Math.floor(n / 2), n - 1][Math.floor((i % 9) / 3)] * n +
        [0, Math.floor(n / 2), n - 1][i % 3],
    );
  const small = Uint8Array.from(map, (i) => s[i]);
  try {
    const cornerState = pieces(small, C3, corners);
    if (n % 2) validate(small);
    else {
      // Preserve existing pairs when choosing a legal virtual edge for each slot.
      const used = new Set<number>(),
        pending: number[] = [];
      const perm: number[] = [],
        ori: number[] = [];
      E.forEach(([a, b], i) => {
        const str = faces[small[a]] + faces[small[b]];
        const id = edges.findIndex((e) => e === str || e === str[1] + str[0]);
        if (id < 0 || used.has(id)) pending.push(i);
        else {
          used.add(id);
          perm[i] = id;
          ori[i] = Number(edges[id] !== str);
        }
      });
      const free = edges.map((_, i) => i).filter((i) => !used.has(i));
      pending.forEach((i, j) => {
        perm[i] = free[j];
        ori[i] = 0;
      });
      const a = pending[0] ?? 0,
        b = pending[1] ?? (a + 1) % 12;
      if (parity(perm) !== parity(cornerState.perm))
        [perm[a], perm[b]] = [perm[b], perm[a]];
      if (ori.reduce((a, b) => a + b, 0) % 2) ori[a] ^= 1;
      E.forEach((pair, i) =>
        pair.forEach(
          (cell, j) =>
            (small[cell] = faces.indexOf(edges[perm[i]][ori[i] ^ j])),
        ),
      );
      for (let i = 4; i < 54; i += 9) small[i] = Math.floor(i / 9);
    }
    return { small, corners: cornerState };
  } catch (e) {
    if (e instanceof Invalid) e.cells = e.cells.map((i) => map[i]);
    throw e;
  }
}
export function simplify(path: string[]) {
  const out: string[] = [];
  for (const m of path) {
    const key = m.replace(/['2]$/, ""),
      last = out.at(-1);
    if (!last || last.replace(/['2]$/, "") !== key) {
      out.push(m);
      continue;
    }
    out.pop();
    const count = (parse(last).turn + parse(m).turn + 4) % 4;
    if (count) out.push(key + ["", "", "2", "'"][count]);
  }
  return out;
}
