import { faces, parse, order, type State } from "../core/state";
import type { Phase } from "../core/reduction";
import { Playback } from "./playback";

const key = "cube-assistant-session-v2";
export const directions = "上右前下左后";
export const fixed = (n: number, i: number) =>
  n % 2 === 1 && i % (n * n) === Math.floor((n * n) / 2);
export function describe(m: string) {
  const { face, depth, turn, wide } = parse(m);
  return (
    directions[faces.indexOf(face)] +
    "面" +
    (wide
      ? "前 " + depth + " 层一起"
      : depth > 1
        ? "第 " + depth + " 层"
        : "外层") +
    " · " +
    (turn === 2 ? "转 180°" : turn === 1 ? "顺时针 90°" : "逆时针 90°")
  );
}
export function save(
  p: Playback,
  phases: Phase[],
  colors: string[],
  follow: boolean,
) {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        state: Array.from(p.frames[0]),
        path: p.path,
        index: p.index,
        phases,
        colors,
        follow,
      }),
    );
    return true;
  } catch {
    return false;
  }
}
export function load() {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "null");
    if (!data) return;
    const state: State = Uint8Array.from(data.state);
    if (
      ![2, 3, 4, 5, 6].includes(order(state)) ||
      state.some((x) => x > 6) ||
      data.colors.length !== 7 ||
      !data.colors.every((c: string) => /^#[0-9a-f]{6}$/i.test(c)) ||
      !Array.isArray(data.path) ||
      !Array.isArray(data.phases) ||
      !Number.isInteger(data.index)
    )
      return;
    const playback = new Playback(state, data.path);
    playback.seek(data.index);
    return {
      playback,
      phases: (data.phases as Phase[]).map(({ name, start }) => ({
        start,
        name: name
          .replace(/^奇偶校正$/, "特殊情况处理")
          .replace(/^还原中心(?= · |$)/, "还原中心色块")
          .replace(/^三阶还原$/, "按三阶步骤还原"),
      })),
      colors: data.colors as string[],
      follow: Boolean(data.follow && data.path.length),
    };
  } catch {
    return;
  }
}
export function paintNet(
  net: HTMLElement,
  s: State,
  inks: string[],
  bad: number[],
  paint: (i: number) => void,
) {
  const n = order(s);
  if (net.dataset.size !== String(n)) {
    net.dataset.size = String(n);
    net.replaceChildren();
    const slots = [
      [2, 1],
      [3, 2],
      [2, 2],
      [2, 3],
      [1, 2],
      [4, 2],
    ];
    slots.forEach(([x, y], f) => {
      const face = document.createElement("div");
      face.style.gridArea = y + " / " + x;
      face.style.gridTemplateColumns = "repeat(" + n + ",1fr)";
      face.dataset.name = directions[f] + " " + faces[f];
      for (let j = 0; j < n * n; j++) {
        const i = f * n * n + j,
          b = document.createElement("button");
        b.onclick = () => paint(i);
        b.dataset.i = String(i);
        b.title =
          directions[f] +
          "面 " +
          (Math.floor(j / n) + 1) +
          " 行 " +
          ((j % n) + 1) +
          " 列";
        b.setAttribute("aria-label", b.title);
        if (fixed(n, i)) b.textContent = faces[f];
        face.append(b);
      }
      net.append(face);
    });
  }
  net.querySelectorAll("button").forEach((b) => {
    const i = Number(b.dataset.i);
    b.style.backgroundColor = inks[s[i]];
    b.classList.toggle("invalid", bad.includes(i));
  });
}
export function keepAwake() {
  let lock: WakeLockSentinel | undefined,
    enabled = false,
    pending = false;
  const label = document.getElementById("awake")!;
  async function update() {
    if (!enabled || document.hidden) {
      await lock?.release();
      lock = undefined;
      return;
    }
    if (pending || (lock && !lock.released)) return;
    pending = true;
    try {
      lock = await navigator.wakeLock.request("screen");
      if (!enabled || document.hidden) {
        await lock.release();
        return;
      }
      label.textContent = "屏幕常亮已开启";
      lock.onrelease = () => {
        label.textContent = "屏幕常亮已释放";
      };
    } catch {
      label.textContent = "设备未允许常亮，请留意锁屏";
    } finally {
      pending = false;
    }
  }
  document.addEventListener("visibilitychange", update);
  return (on: boolean) => {
    if (enabled !== on) {
      enabled = on;
      void update();
    }
  };
}
