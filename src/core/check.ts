import { Invalid, layout, order, validate, type State } from "./state";
import { validateOrbits } from "./reduction";
export function partial(s: State) {
  const n = order(s),
    buckets = new Map<string, number[]>();
  layout(n).forEach(({ p }, i) => {
    const key = p.join();
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(i);
  });
  const seen = new Map<string, number[]>();
  for (const cells of buckets.values()) {
    const ids = cells.map((i) => s[i]).filter((x) => x < 6);
    if (new Set(ids.map((x) => x % 3)).size !== ids.length)
      return new Invalid("同一块上不能出现相同色或相对色", cells);
    if (
      ids.length === cells.length &&
      (ids.length === 3 || (n === 3 && ids.length === 2))
    ) {
      const key = ids.sort().join();
      if (seen.has(key))
        return new Invalid(
          "发现重复的" + (ids.length === 3 ? "角块" : "棱块"),
          [...seen.get(key)!, ...cells],
        );
      seen.set(key, cells);
    }
  }
  for (let f = 0; f < 6; f++)
    if (s.filter((x) => x === f).length > n * n)
      return new Invalid(
        "有颜色超出数量限制",
        Array.from(s.keys()).filter((i) => s[i] === f),
      );
}
function issue(s: State) {
  try {
    validate(s);
    validateOrbits(s);
  } catch (e) {
    if (e instanceof Invalid) return e;
    throw e;
  }
}
export function check(s: State, suggest: boolean) {
  const n = order(s),
    error = partial(s) ?? issue(s);
  if (!error) return { message: "检查通过，状态符合还原规则", cells: [] };
  const result: { message: string; cells: number[]; fix?: number[] } = {
    message: error.message,
    cells: error.cells,
  };
  if (!suggest || s.includes(6)) return result;
  const ids = Array.from(s.keys()).filter(
    (i) => !(n % 2 && i % (n * n) === Math.floor((n * n) / 2)),
  );
  // Twisting one corner changes three stickers. Try either cycle before pair swaps.
  const positions = layout(n);
  for (const i of ids) {
    const cells = positions.flatMap(({ p }, j) =>
      p.join() === positions[i].p.join() ? [j] : [],
    );
    if (cells.length !== 3 || cells[0] !== i) continue;
    for (const r of [cells, cells.slice().reverse()]) {
      const trial = s.slice();
      r.forEach((j, k) => (trial[j] = s[r[(k + 1) % 3]]));
      if (!issue(trial)) return { ...result, fix: r };
    }
  }
  const candidates = error.cells.length ? error.cells : ids;
  const v = s.slice();
  for (const i of candidates) {
    if (!ids.includes(i)) continue;
    for (const j of ids) {
      if (s[i] === s[j]) continue;
      v[i] = s[j];
      v[j] = s[i];
      if (!issue(v)) return { ...result, fix: [i, j] };
      v.set(s);
    }
  }
  return result;
}
