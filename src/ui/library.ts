import { Capacitor, registerPlugin } from "@capacitor/core";
const files = registerPlugin<{
  share(data: { json: string; all: boolean }): Promise<void>;
}>("ProgressFiles");
import { Playback } from "./playback";
import { order, parse } from "../core/state";
import type { Phase } from "../core/reduction";
export type RecordData = {
  state: number[];
  path: string[];
  index: number;
  colors: string[];
  phases: Phase[];
  name: string;
};
export function decode(x: RecordData) {
  if (
    !Array.isArray(x.state) ||
    ![24, 54, 96, 150, 216].includes(x.state.length) ||
    !x.state.every((i) => Number.isInteger(i) && i >= 0 && i <= 6) ||
    !Array.isArray(x.colors) ||
    x.colors.length !== 7 ||
    !x.colors.every(
      (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c),
    ) ||
    new Set(x.colors).size !== 7 ||
    !Array.isArray(x.path) ||
    x.path.length > 4000 ||
    !x.path.every((m) => typeof m === "string" && parse(m)) ||
    !Number.isInteger(x.index) ||
    x.index < 0 ||
    x.index > x.path.length ||
    !Array.isArray(x.phases) ||
    !x.phases.every(
      (g) =>
        typeof g.name === "string" &&
        Number.isInteger(g.start) &&
        g.start >= 0 &&
        g.start < x.path.length,
    )
  )
    throw Error("文件格式错误");
  const s = Uint8Array.from(x.state),
    n = order(s);
  if (
    n % 2 &&
    s.some(
      (c, i) =>
        i % (n * n) === Math.floor((n * n) / 2) &&
        c !== Math.floor(i / (n * n)),
    )
  )
    throw Error("正中心颜色错误");
  const playback = new Playback(s, x.path);
  playback.seek(x.index);
  return playback;
}
export function library(
  current: () => RecordData,
  restore: (x: RecordData) => void,
) {
  const d = document.createElement("dialog");
  d.id = "library";
  d.innerHTML =
    '<h2>进度管理<button>关闭</button></h2><p>各阶独立自动保存。另存的记录可随时恢复。</p><div class="row"><input maxlength="36" placeholder="进度名称（可选）"><button class="blue">另存当前</button></div><div id="records"></div><div class="row"><button>分享当前</button><button>备份全部</button><button>导入</button></div><input hidden type="file" accept=".json,application/json"><small role="status"></small>';
  document.body.append(d);
  const [close, add, share, backup, read] = d.querySelectorAll("button"),
    [title, input] = d.querySelectorAll("input"),
    note = d.querySelector("small")!,
    list = d.querySelector("#records")!;
  const key = "cube-library-1";
  function records(): RecordData[] {
    return JSON.parse(localStorage.getItem(key) || "[]");
  }
  function put(items: RecordData[]) {
    try {
      localStorage.setItem(key, JSON.stringify(items));
      show();
      note.textContent = "已保存到本机";
    } catch {
      note.textContent = "本机空间不足，请先导出备份";
    }
  }
  function show() {
    list.replaceChildren();
    records().forEach((x, i) => {
      const row = document.createElement("div");
      row.className = "row";
      const b = document.createElement("button"),
        del = document.createElement("button");
      b.textContent =
        Math.sqrt(x.state.length / 6) +
        " 阶 · " +
        x.name +
        " · " +
        x.index +
        "/" +
        x.path.length;
      b.onclick = () => {
        if (confirm("用此进度替换该阶的当前进度？")) {
          restore(x);
          d.close();
        }
      };
      del.textContent = "删除";
      del.onclick = () => {
        if (confirm("删除这条记录？")) put(records().filter((_, j) => j !== i));
      };
      row.append(b, del);
      list.append(row);
    });
  }
  close.onclick = () => d.close();
  add.onclick = () => {
    put([
      { ...current(), name: title.value.trim() || new Date().toLocaleString() },
      ...records(),
    ]);
    title.value = "";
  };
  async function send(items: RecordData[], all = false) {
    if (Capacitor.getPlatform() === "android") {
      try {
        await files.share({ json: JSON.stringify({ version: 1, items }), all });
      } catch {
        note.textContent = "系统分享不可用，请检查设备设置";
      }
      return;
    }
    const file = new File(
      [JSON.stringify({ version: 1, items })],
      all ? "cube-backup.json" : "cube-state.json",
      { type: "application/json" },
    );
    if (!all && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    const a = document.createElement("a");
    a.download = file.name;
    a.href = URL.createObjectURL(file);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  share.onclick = () => send([current()]);
  backup.onclick = () => {
    const items = records();
    for (let n = 2; n <= 6; n++) {
      const item = localStorage.getItem("cube-slot-" + n);
      if (item) items.push(JSON.parse(item));
    }
    send(items, true);
  };
  read.onclick = () => input.click();
  input.onchange = async () => {
    try {
      const file = input.files![0];
      if (file.size > 4000000) throw Error();
      const { version, items } = JSON.parse(await file.text());
      if (
        version !== 1 ||
        !Array.isArray(items) ||
        !items.length ||
        items.length > 300
      )
        throw Error();
      for (const x of items) {
        decode(x);
        if (typeof x.name !== "string") throw Error();
      }
      put([...items, ...records()]);
    } catch {
      note.textContent = "无法导入，请检查进度文件";
    } finally {
      input.value = "";
    }
  };
  return () => {
    try {
      show();
      note.textContent = "点击记录恢复，分享会导出当前进度文件";
    } catch {
      note.textContent = "无法读取本机存储";
    }
    d.showModal();
  };
}
