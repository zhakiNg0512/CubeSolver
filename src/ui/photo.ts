import { classify, project, sample, type Point, type RGB } from "../core/photo";
import { detect } from "../core/detect";
import { faces } from "../core/state";
import { directions, fixed } from "./session";
import "./photo.css";

export function photoPanel(
  colors: string[],
  apply: (face: number, values: number[]) => void,
) {
  const dlg = document.createElement("dialog");
  dlg.id = "scanner";
  dlg.innerHTML = `
 <h2>照片填色 <button id="leaveScan">关闭</button></h2>
 <div class="row"><select id="side" aria-label="要拍摄的面"></select><span id="orientation"></span></div>
 <div class="row"><button id="snap">拍照</button><button id="pick">选择图片</button>
 <input hidden type="file" accept="image/*" id="filePick"><input hidden type="file" accept="image/*" capture="environment" id="nativeSnap"></div>
 <div id="batch" class="row"></div><button id="unify" hidden>六面统一识别与核对</button><div id="photoHint" role="status"></div>
 <video playsinline muted hidden></video>
 <div id="workspace" hidden>
 <div><canvas id="grid"></canvas><div class="row"><button id="rotate">顺时针旋转</button><button id="fit">铺满图片</button></div></div>
 <div><strong>核对识别结果</strong><p>虚线格请重点核对。先选下方颜色再点格子，可把该格设为本张照片的颜色样本。</p>
 <div id="draft"></div><div id="inks"></div>
 <button id="learn">按修正样本重新识别</button>
 <button id="keep">暂存并拍下一面</button><button id="write" class="blue">确认填入这一面</button></div>
 </div><small>照片只在本机处理。确认后可用「撤销」还原整面。</small>`;
  document.body.append(dlg);
  const get = (id: string) => dlg.querySelector<HTMLButtonElement>("#" + id)!;
  const side = dlg.querySelector<HTMLSelectElement>("#side")!;
  const video = dlg.querySelector("video")!,
    canvas = dlg.querySelector("canvas")!,
    ctx = canvas.getContext("2d")!;
  const src = document.createElement("canvas"),
    srcCtx = src.getContext("2d", { willReadFrequently: true })!;
  const hint = get("photoHint"),
    space = get("workspace");
  let n = 3,
    ink = 0,
    points: Point[] = [],
    samples: RGB[] = [],
    labels = new Map<number, number>(),
    result: ReturnType<typeof classify> = [],
    drag = -1,
    epoch = 0,
    stream: MediaStream | undefined;
  const swatch = (i: number) => '<i style="background:' + colors[i] + '"></i>';
  function orientation() {
    const f = side.selectedIndex,
      up = [5, 0, 0, 2, 0, 0][f];
    get("orientation").innerHTML =
      "上边靠 " + swatch(up) + directions[up] + "面 " + faces[up];
  }
  side.onchange = () => {
    orientation();
    if (!space.hidden) recognize();
  };
  function stop() {
    epoch++;
    stream?.getTracks().forEach((t) => t.stop());
    stream = undefined;
    video.pause();
    video.srcObject = null;
    video.hidden = true;
    get("snap").textContent = "拍照";
  }
  dlg.onclose = () => {
    stop();
    src.width = canvas.width = 0;
    samples = [];
    points = [];
    labels.clear();
    get("draft").replaceChildren();
    space.hidden = true;
  };
  get("leaveScan").onclick = () => dlg.close();
  function draw() {
    ctx.drawImage(src, 0, 0);
    const width = canvas.width / canvas.clientWidth;
    ctx.lineWidth = width * 1.5;
    try {
      const at = project(points);
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        ctx.moveTo(...at(0, i / n));
        ctx.lineTo(...at(1, i / n));
        ctx.moveTo(...at(i / n, 0));
        ctx.lineTo(...at(i / n, 1));
      }
      ctx.strokeStyle = "#061530";
      ctx.lineWidth = width * 3;
      ctx.stroke();
      ctx.strokeStyle = "white";
      ctx.lineWidth = width * 1.25;
      ctx.stroke();
    } catch {
      hint.textContent = "四角不能交叉，请重新对齐";
    }
    for (const pt of points) {
      ctx.beginPath();
      ctx.arc(...pt, 8 * width, 0, 2 * Math.PI);
      ctx.fillStyle = "#265ff4";
      ctx.fill();
      ctx.strokeStyle = "white";
      ctx.stroke();
    }
  }
  function preview() {
    const grid = get("draft");
    grid.style.gridTemplateColumns = "repeat(" + n + ",1fr)";
    grid.replaceChildren(
      ...result.map(({ id, uncertain, confidence }, i) => {
        const b = document.createElement("button");
        b.style.backgroundColor = colors[id];
        b.classList.toggle("unsure", uncertain);
        b.title = "匹配度 " + confidence + "%";
        if (uncertain) b.textContent = confidence + "%";
        b.ariaLabel =
          "第" +
          (Math.floor(i / n) + 1) +
          "行第" +
          ((i % n) + 1) +
          "列 " +
          directions[id];
        if (fixed(n, i)) {
          b.disabled = true;
          b.textContent = faces[id];
        } else if (labels.has(i)) b.textContent = "✓";
        b.onclick = () => {
          labels.set(i, ink);
          result[i] = { id: ink, uncertain: false, confidence: 100 };
          preview();
        };
        return b;
      }),
    );
    get("inks").replaceChildren(
      ...colors.slice(0, 6).map((_, i) => {
        const b = document.createElement("button");
        b.innerHTML = swatch(i) + directions[i];
        b.classList.toggle("chosen", i === ink);
        b.onclick = () => {
          ink = i;
          preview();
        };
        return b;
      }),
    );
  }
  function learn() {
    if (n % 2) labels.set(Math.floor((n * n) / 2), side.selectedIndex);
    result = classify(samples, colors, labels);
    preview();
  }
  get("learn").onclick = learn;
  function recognize() {
    draw();
    try {
      samples = sample(
        srcCtx.getImageData(0, 0, src.width, src.height),
        n,
        points,
      );
      labels.clear();
      learn();
      get("write").disabled = false;
      get("learn").disabled = false;
      hint.textContent = "拖动蓝点对齐整面的四角。移动网格或旋转会重新取色。";
    } catch (e) {
      hint.textContent = (e as Error).message;
      get("write").disabled = true;
      get("learn").disabled = true;
    }
  }
  function reset(full = false) {
    const w = (canvas.width = src.width),
      h = (canvas.height = src.height);
    const a = full ? 0 : (w - 0.82 * Math.min(w, h)) / 2,
      b = full ? 0 : (h - 0.82 * Math.min(w, h)) / 2;
    points = [
      [a, b],
      [w - a, b],
      [w - a, h - b],
      [a, h - b],
    ];
    if (!full) {
      const found = detect(srcCtx.getImageData(0, 0, w, h));
      if (found) points = found;
    }
    space.hidden = false;
    recognize();
  }
  get("fit").onclick = () => reset(true);
  get("rotate").onclick = () => {
    const temp = document.createElement("canvas");
    temp.width = src.height;
    temp.height = src.width;
    const c = temp.getContext("2d")!;
    c.translate(temp.width, 0);
    c.rotate(Math.PI / 2);
    c.drawImage(src, 0, 0);
    src.width = temp.width;
    src.height = temp.height;
    srcCtx.drawImage(temp, 0, 0);
    reset();
  };
  function point(e: PointerEvent): Point {
    const r = canvas.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * canvas.width,
      Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * canvas.height,
    ];
  }
  canvas.onpointerdown = (e) => {
    const [x, y] = point(e),
      dist = points.map(([a, b]) => Math.hypot(a - x, b - y));
    if (Math.min(...dist) > (36 * canvas.width) / canvas.clientWidth) return;
    drag = dist.indexOf(Math.min(...dist));
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag >= 0 && canvas.hasPointerCapture(e.pointerId)) {
      points[drag] = point(e);
      draw();
    }
  };
  canvas.onlostpointercapture = () => {
    if (drag >= 0) {
      drag = -1;
      recognize();
    }
  };
  function load(image: CanvasImageSource, w: number, h: number) {
    const scale = Math.min(1, 1400 / Math.max(w, h));
    src.width = Math.round(w * scale);
    src.height = Math.round(h * scale);
    srcCtx.drawImage(image, 0, 0, src.width, src.height);
    stop();
    reset();
  }
  for (const id of ["filePick", "nativeSnap"]) {
    const input = dlg.querySelector<HTMLInputElement>("#" + id)!;
    input.onchange = async () => {
      const file = input.files?.[0];
      input.value = "";
      if (!file) return;
      stop();
      const current = epoch;
      try {
        const bitmap = await createImageBitmap(file);
        try {
          if (current === epoch) load(bitmap, bitmap.width, bitmap.height);
        } finally {
          bitmap.close();
        }
      } catch {
        hint.textContent = "图片无法读取，请选择清晰的 JPG 或 PNG 图片";
      }
    };
  }
  get("pick").onclick = () => {
    stop();
    get("filePick").click();
  };
  get("snap").onclick = async () => {
    if (stream) {
      if (video.videoWidth) load(video, video.videoWidth, video.videoHeight);
      return;
    }
    if (
      /Android|iPhone|iPad/i.test(navigator.userAgent) ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      get("nativeSnap").click();
      return;
    }
    stop();
    const current = epoch;
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      if (epoch !== current || !dlg.open) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = media;
      video.srcObject = media;
      video.hidden = false;
      space.hidden = true;
      await video.play();
      get("snap").textContent = "拍下这一面";
      hint.textContent = "正对魔方面，尽量避免反光";
    } catch {
      if (current === epoch) {
        stop();
        hint.textContent = "未能打开摄像头，请检查权限或选择已有图片";
      }
    }
  };

  const batch = new Map<number, { rgb: RGB[]; labels: Map<number, number> }>();
  function progress() {
    get("unify").hidden = batch.size !== 6;
    get("batch").replaceChildren(
      ...[...faces].map((f, i) => {
        const b = document.createElement("button");
        b.textContent = directions[i] + (batch.has(i) ? " ✓" : "");
        b.classList.toggle("blue", i === side.selectedIndex);
        b.onclick = () => {
          side.selectedIndex = i;
          orientation();
          stop();
          space.hidden = true;
          hint.textContent = "请重新拍摄或选择这一面";
          progress();
        };
        return b;
      }),
    );
  }
  side.addEventListener("change", progress);
  get("keep").onclick = () => {
    if (get("write").disabled) return;
    batch.set(side.selectedIndex, { rgb: samples, labels: new Map(labels) });
    space.hidden = true;
    const missing = [...faces].findIndex((_, i) => !batch.has(i));
    if (missing >= 0) side.selectedIndex = missing;
    orientation();
    progress();
    hint.textContent =
      missing < 0
        ? "六面已齐，请统一识别。点上方面名可重拍"
        : "已暂存 " + batch.size + " / 6 面，请拍摄下一面";
  };
  get("unify").onclick = () => {
    stop();
    const all: RGB[] = [],
      marks = new Map<number, number>();
    for (let f = 0; f < 6; f++) {
      const v = batch.get(f)!;
      v.labels.forEach((c, i) => marks.set(all.length + i, c));
      all.push(...v.rgb);
    }
    const values = classify(all, colors, marks);
    const review = document.createElement("dialog");
    review.id = "review";
    review.innerHTML =
      '<h2>核对六面</h2><p>选择颜色后点格子修改。数字为匹配度，低匹配请对照实物。</p><div class="row"></div><section></section><p></p><div class="row"><button>返回重拍</button><button class="blue">确认六面</button></div>';
    dlg.append(review);
    const [cancel, ok] = review.querySelectorAll("button");
    const summary = review.querySelectorAll("p")[1];
    function count() {
      summary.textContent = [...directions]
        .map((f, i) => f + values.filter((v) => v.id === i).length)
        .join(" · ");
    }
    for (let i = 0; i < 6; i++) {
      const b = document.createElement("button");
      b.innerHTML = swatch(i);
      b.onclick = () => {
        ink = i;
        review
          .querySelectorAll("button")
          .forEach((x) => x.classList.toggle("selected", x === b));
      };
      review.querySelector(".row")!.append(b);
    }
    review.querySelector("button")!.click();
    for (let f = 0; f < 6; f++) {
      const face = document.createElement("div");
      face.style.gridTemplateColumns = "repeat(" + n + ",1fr)";
      const title = document.createElement("b");
      title.textContent = directions[f] + "面";
      title.style.gridColumn = "1/-1";
      face.append(title);
      values.slice(f * n * n, (f + 1) * n * n).forEach((v, i) => {
        const b = document.createElement("button");
        b.style.background = colors[v.id];
        b.textContent = v.uncertain ? v.confidence + "%" : "";
        b.disabled = fixed(n, i);
        b.onclick = () => {
          v.id = ink;
          b.style.background = colors[ink];
          b.textContent = "✓";
          count();
        };
        face.append(b);
      });
      review.querySelector("section")!.append(face);
    }
    count();
    cancel.onclick = () => review.close();
    ok.onclick = () => {
      apply(
        0,
        values.map((v) => v.id),
      );
      review.close();
      dlg.close();
    };
    review.onclose = () => review.remove();
    review.showModal();
  };
  get("write").onclick = () => {
    if (space.hidden || result.length !== n * n) return;
    apply(
      side.selectedIndex,
      result.map((r) => r.id),
    );
    dlg.close();
  };
  return (size: number, face: number) => {
    n = size;
    batch.clear();
    ink = 0;
    side.replaceChildren(
      ...[...faces].map(
        (f, i) => new Option(directions[i] + "面 " + f, String(i)),
      ),
    );
    side.selectedIndex = face;
    progress();
    orientation();
    space.hidden = true;
    hint.textContent = "选择要填的面，按上边提示拍摄单面正面照。";
    dlg.showModal();
  };
}
