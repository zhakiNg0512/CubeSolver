import { photoPanel } from "./ui/photo";
import { androidBack } from "./ui/platform";
import "./style.css";
import "./extra.css";
import { order, faces, inverse } from "./core/state";
import {
  directions,
  fixed,
  describe,
  keepAwake,
  save,
  load,
  paintNet,
} from "./ui/session";
import type { Phase } from "./core/reduction";
import license from "../LICENSE?raw";
import notices from "../THIRD_PARTY_LICENSES.md?raw";
import {
  names,
  solved,
  validate,
  Invalid,
  done,
  scramble,
  type State,
} from "./core/state";
import { scene, colors } from "./render/scene";
import { Playback } from "./ui/playback";
import { Client } from "./workers/client";
const el = (id: string) => document.getElementById(id) as HTMLButtonElement;
const icons: Record<string, string> = {
  help: "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M9 9a3 3 0 1 1 5 2l-2 2v1 M12 17h.01",
  home: "M3 10V4m0 6h6M3 10a9 9 0 1 1 2 8",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  undo: "M9 4l-6 6 6 6M3 10h11q7 0 7 9",
  clear: "M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4 0v-7",
  reset: "M3 10V4m0 6h6M3 10a9 9 0 1 1 2 8",
  shuffle:
    "M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3",
  solve:
    "M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z M20 2v5m-2.5-2.5h5",
  first: "M5 5v14M18 5 9 12l9 7Z",
  last: "M19 5v14M6 5l9 7-9 7Z",
  back: "M16 5l-7 7 7 7",
  next: "M8 5l7 7-7 7",
  play: "M7 4l13 8-13 8Z",
  pause: "M7 5h3v14H7zM14 5h3v14h-3Z",
};
const icon = (k: string) =>
  '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="' +
  (["play", "pause"].includes(k) ? "currentColor" : "none") +
  '" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="' +
  icons[k] +
  '"/></svg>';
for (const k in icons)
  if (el(k)) {
    const b = el(k);
    b.title = b.ariaLabel || b.textContent || "";
    b.insertAdjacentHTML("afterbegin", icon(k));
  }

const defaults = colors.slice(),
  saved = load(),
  awake = keepAwake();
if (saved) colors.splice(0, 7, ...saved.colors);
let phases: Phase[] = saved?.phases ?? [],
  following = saved?.follow ?? false;
const sizes = ["two", "three", "four", "five", "six"];
const custom = () => colors.some((c, i) => c !== defaults[i]);
let n = saved ? order(saved.playback.state) : 3,
  color = 0,
  p = saved?.playback ?? new Playback(solved(n)),
  history: State[] = [],
  bad: number[] = [];
const view = scene(el("view"), paint);
function paint(i: number) {
  if (following) return;
  if (busy() || p.active || p.playing) return;
  if (fixed(n, i)) {
    message("奇数阶正中心颜色固定");
    return;
  }
  if (p.state[i] === color) return;
  const s = p.state.slice();
  s[i] = color;
  edit(s);
}
const client = new Client(render, (path, error, groups, cells) => {
  bad = cells ?? [];
  phases = groups ?? [];
  if (path) {
    p = new Playback(p.state, path);
    view.home();
    message("已生成解法，点击播放开始还原");
  } else message(error || "求解失败", true);
  refresh();
});
const busy = () => client.status === "求解中";
const range = el("range") as unknown as HTMLInputElement;
const dialog = document.querySelector("dialog")!;
const details = document.createElement("details");
details.innerHTML =
  '<summary>开源许可</summary><pre style="white-space:pre-wrap;font-size:11px;overflow-wrap:anywhere"></pre>';
details.querySelector("pre")!.textContent = license + "\n" + notices;
details.style.marginBottom = "16px";
dialog.insertBefore(details, el("close"));
const direction = document.createElement("small");
el("counter").after(direction);
function message(t = "", err = false) {
  el("msg").textContent =
    t ||
    (custom() ? "自定义配色 · 按配色面板握持" : "白下 · 蓝前 · 黄上 · 红右");
  el("msg").classList.toggle("error", err);
}
function edit(s: State, save = true) {
  if (save) history.push(p.state);
  phases = [];
  following = false;
  p = new Playback(s);
  bad = [];
  message();
  refresh();
}
function refresh() {
  view.sync(p.state, bad);
  render();
}
let shown: Playback | undefined;
const note = document.createElement("small");
note.id = "saveNote";
document.querySelector(".player")!.append(note);
const main = document.querySelector("main")!,
  flat = document.querySelector<HTMLElement>(".flat")!;
function render() {
  const locked = busy(),
    len = p.path.length;
  document.querySelector("main")!.classList.toggle("replay", len > 0);
  el("status").textContent = "求解器" + client.status;
  el("status").classList.toggle("ready", client.status === "就绪");
  for (const k of [
    ...sizes,
    "scan",
    "settings",
    "shuffle",
    "undo",
    "clear",
    "reset",
  ])
    el(k).disabled = locked;
  el("undo").disabled = locked || !history.length;
  el("solve").disabled = client.status === "准备中";
  el("solve").innerHTML = locked
    ? "取消求解"
    : client.status === "加载失败"
      ? "重新加载"
      : icon("solve") + "开始求解";
  sizes.forEach((key, i) => el(key).classList.toggle("on", n === i + 2));
  el("count").textContent =
    "已填 " + p.state.filter((x) => x < 6).length + " / " + p.state.length;
  el("palette").innerHTML = colors
    .slice(0, 6)
    .map(
      (c, i) =>
        '<button aria-pressed="' +
        (color === i) +
        '" class="' +
        (color === i ? "on" : "") +
        '"><i style="background:' +
        c +
        '"></i>' +
        (custom() ? directions[i] : names[i]) +
        " " +
        (n * n - p.state.filter((x) => x === i).length) +
        "</button>",
    )
    .join("");
  Array.from(el("palette").children).forEach(
    (b, i) =>
      ((b as HTMLElement).onclick = () => {
        color = i;
        render();
      }),
  );
  el("counter").textContent = p.index + " / " + len;
  const next = p.path[p.index];
  direction.textContent = following
    ? ""
    : next
      ? describe(next)
      : len
        ? "已复原"
        : "";
  range.max = String(len);
  range.value = String(p.index);
  range.disabled = !len || locked;
  for (const k of ["first", "last", "back", "play", "next"])
    el(k).disabled = !len || locked;
  el("play").innerHTML = icon(p.playing ? "pause" : "play");
  el("play").title = el("play").ariaLabel = p.playing ? "暂停" : "播放";
  const steps = el("steps");

  const stage = el("phases") as unknown as HTMLSelectElement;
  const groups = phases.length ? phases : [{ start: 0, name: n + " 阶还原" }];
  if (shown !== p) {
    shown = p;
    steps.textContent = len ? "" : "求解后将在这里显示还原公式";
    const start = new Set(groups.map((g) => g.start));
    p.path.forEach((m, i) => {
      const b = document.createElement("button");
      b.textContent = m;
      b.title = "第 " + (i + 1) + " 步 · " + describe(m);
      if (start.has(i)) b.className = "phase";
      b.onclick = () => seek(i + 1);
      steps.append(b);
    });
    stage.replaceChildren(
      ...groups.map(
        (g) => new Option(g.name + " · " + (g.start + 1), String(g.start)),
      ),
    );
    stage.onchange = () => seek(Number(stage.value));
  }
  steps.querySelector(".blue")?.classList.remove("blue");
  steps.children[p.index - 1]?.classList.add("blue");
  stage.value = String(
    groups.filter((g) => g.start <= p.index).at(-1)?.start ?? 0,
  );
  stage.disabled = locked;
  stage.parentElement!.hidden = !len;
  main.classList.toggle("following", following);
  awake(following);
  el("guide").hidden = !following;
  el("follow").textContent = following ? "退出跟做" : "跟做模式";
  el("follow").disabled = locked;
  el("instruction").textContent = next
    ? next + "　" + describe(next)
    : "全部完成，魔方已复原";
  el("advance").disabled = !next;
  el("retreat").disabled = !p.index;
  view.focus(following ? next : undefined);
  if (!flat.hidden) paintNet(el("net"), p.state, colors, bad, paint);
  note.textContent = save(p, phases, colors, following)
    ? len
      ? "进度已自动保存到本机"
      : ""
    : "浏览器未允许本地保存";
  if (len)
    steps.scrollLeft =
      (steps.children[Math.max(0, p.index - 1)] as HTMLElement).offsetLeft -
      steps.clientWidth / 2;
}
function seek(i: number) {
  if (!busy()) {
    p.seek(i);
    refresh();
  }
}
function step(d: number) {
  if (!busy()) {
    p.step(d);
    refresh();
    view.frame(p);
  }
}
function toggle() {
  if (!busy() && p.path.length) {
    p.toggle();
    render();
    view.frame(p);
  }
}
for (const [i, k] of sizes.entries())
  el(k).onclick = () => {
    const size = i + 2;
    if (n === size) return;
    n = size;
    history = [];
    view.home();
    edit(solved(n), false);
  };
el("home").onclick = view.home;
el("plus").onclick = () => view.zoom(0.86);
el("minus").onclick = () => view.zoom(1.16);
el("help").onclick = () => dialog.showModal();
el("close").onclick = () => dialog.close();
el("undo").onclick = () => edit(history.pop()!, false);
el("reset").onclick = () => {
  view.home();
  edit(solved(n));
};
el("clear").onclick = () =>
  edit(solved(n).map((x, i) => (fixed(n, i) ? x : 6)));
el("shuffle").onclick = () => edit(scramble(n));
el("solve").onclick = () => {
  if (busy()) return client.cancel();
  if (client.status === "加载失败") {
    client.restart();
    render();
    return;
  }
  p.seek(p.index);
  bad = [];
  try {
    validate(p.state);
  } catch (e) {
    if (e instanceof Invalid) {
      bad = e.cells;
      message(e.message, true);
      refresh();
      return;
    }
    throw e;
  }
  refresh();
  if (done(p.state)) return message("魔方已复原");
  message("正在计算还原步骤…");
  client.run(p.state);
};
el("first").onclick = () => seek(0);
el("last").onclick = () => seek(p.path.length);
el("next").onclick = () => step(1);
el("back").onclick = () => step(-1);
el("play").onclick = toggle;
range.oninput = () => seek(+range.value);
window.addEventListener("keydown", (e) => {
  if (
    document.querySelector("dialog[open]") ||
    e.target instanceof HTMLSelectElement ||
    e.target instanceof HTMLInputElement
  )
    return;
  if (following && e.code === "Space") return;
  if (e.code === "Space" || e.key === "ArrowLeft" || e.key === "ArrowRight") {
    if (!p.path.length) return;
    e.preventDefault();
    if (e.code === "Space") {
      if (!e.repeat) toggle();
    } else step(e.key === "ArrowLeft" ? -1 : 1);
  }
});
const toggleNet = () => {
  flat.hidden = !flat.hidden;
  main.classList.toggle("withNet", !flat.hidden);
  el("netToggle").textContent = flat.hidden ? "展开图" : "收起图";
  el("netToggle").setAttribute("aria-expanded", String(!flat.hidden));
  render();
  if (!flat.hidden) flat.scrollIntoView({ block: "nearest" });
};
el("zoomNet").onclick = () => {
  const enlarged = el("net").classList.toggle("large");
  el("zoomNet").textContent = enlarged ? "缩小" : "放大";
  if (enlarged)
    flat.scrollLeft = flat.scrollWidth * 0.375 - flat.clientWidth / 2;
};
el("netToggle").onclick = el("hideNet").onclick = toggleNet;
el("follow").onclick = () => {
  p.seek(p.index);
  following = !following;
  view.home();
  refresh();
  if (following) main.scrollIntoView({ block: "start" });
};
el("advance").onclick = () => step(1);
el("retreat").onclick = () => step(-1);
const repair = document.querySelector<HTMLDialogElement>("#repair")!;
function reverse() {
  const token =
    el("wrongLayer").value + el("wrongFace").value + el("wrongTurn").value;
  const undo = inverse(token);
  el("reverse").textContent =
    "请拧 " + undo + "　" + describe(undo) + "。恢复后继续原步骤。";
}
el("wrongFace").replaceChildren(
  ...[...faces].map((f, i) => new Option(directions[i] + "面 " + f, f)),
);
for (const id of ["wrongFace", "wrongLayer", "wrongTurn"])
  el(id).onchange = reverse;
el("mistake").onclick = () => {
  seek(p.index);
  el("wrongLayer").replaceChildren(
    ...Array.from(
      { length: Math.floor(n / 2) },
      (_, i) =>
        new Option(
          i ? "第 " + (i + 1) + " 层" : "外层",
          i ? String(i + 1) : "",
        ),
    ),
  );
  reverse();
  repair.showModal();
};
el("resume").onclick = () => repair.close();
const scheme = document.querySelector<HTMLDialogElement>("#scheme")!;
function swatches(palette: string[]) {
  el("schemeMsg").textContent = "";
  el("swatches").replaceChildren(
    ...[...faces].map((f, i) => {
      const l = document.createElement("label"),
        input = document.createElement("input");
      l.textContent = directions[i] + "面 " + f;
      input.type = "color";
      input.value = palette[i];
      l.append(input);
      return l;
    }),
  );
}
el("settings").onclick = () => {
  seek(p.index);
  swatches(colors);
  scheme.showModal();
};
el("defaults").onclick = () => swatches(defaults);
el("discard").onclick = () => scheme.close();
el("apply").onclick = () => {
  const fresh = Array.from(
    document.querySelectorAll<HTMLInputElement>("#swatches input"),
    (b) => b.value,
  );
  if (new Set([...fresh, colors[6]]).size !== 7) {
    el("schemeMsg").textContent = "请勿使用重复颜色或未填贴纸的灰色";
    return;
  }
  colors.splice(0, 6, ...fresh);
  view.recolor();
  scheme.close();
  message();
  refresh();
};
message(saved ? "已恢复上次进度" : "");
refresh();
let last = performance.now();
function animate(now: number) {
  const dt = Math.min(80, now - last);
  last = now;
  if (p.active || p.playing || p.index !== p.target) {
    const index = p.index,
      playing = p.playing;
    p.tick((dt * parseFloat(el("speed").value)) / 500);
    view.frame(p);
    if (index !== p.index || playing !== p.playing) render();
  }
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

const openPhoto = photoPanel(colors, (face, values) => {
  const state = p.state.slice();
  state.set(values, face * n * n);
  edit(state);
  message("已填入" + directions[face] + "面，可继续拍下一面或手动修正");
});
el("scan").onclick = () => {
  if (busy()) return;
  seek(p.index);
  const blank = p.state.indexOf(6);
  openPhoto(n, blank < 0 ? 2 : Math.floor(blank / (n * n)));
};
androidBack(() => {
  if (busy()) {
    client.cancel();
    return true;
  }
  if (p.active || p.playing) {
    seek(p.index);
    return true;
  }
  if (following) {
    el("follow").click();
    return true;
  }
  if (!flat.hidden) {
    toggleNet();
    return true;
  }
  return false;
});
