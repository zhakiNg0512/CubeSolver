import type { Phase } from "../core/reduction";
import WorkerClass from "./solver.worker?worker&inline";
import type { State } from "../core/state";
export class Client {
  worker!: Worker;
  timer = 0;
  id = 0;
  status = "准备中";
  constructor(
    private update: () => void,
    private finish: (
      path?: string[],
      error?: string,
      phases?: Phase[],
      cells?: number[],
    ) => void,
  ) {
    this.restart();
  }
  restart() {
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.status = "准备中";
    const w = (this.worker = new WorkerClass());
    const fail = () => {
      if (w !== this.worker) return;
      clearTimeout(this.timer);
      w.terminate();
      this.status = "加载失败";
      this.finish(undefined, "求解器加载失败，请重试");
    };
    w.onerror = fail;
    this.timer = window.setTimeout(fail, 60000);
    w.onmessage = ({ data }) => {
      if (w !== this.worker) return;
      if (data.ready) {
        clearTimeout(this.timer);
        this.status = "就绪";
        this.update();
        return;
      }
      if (data.id === undefined) return fail();
      if (data.id !== this.id) return;
      clearTimeout(this.timer);
      this.status = "就绪";
      this.finish(data.path, data.error, data.phases, data.cells);
    };
  }
  cancel(message = "已取消求解") {
    this.restart();
    this.finish(undefined, message);
  }
  run(state: State, shorter = false) {
    this.status = "求解中";
    this.worker.postMessage({ state, shorter, id: ++this.id });
    this.timer = window.setTimeout(
      () => this.cancel("求解超过 5 秒，已停止，请重试"),
      5000,
    );
    this.update();
  }
}
