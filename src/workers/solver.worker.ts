import type { Phase } from "../core/reduction";
import { init, solve } from "../core/solver";
try {
  init();
  postMessage({ ready: true });
  self.onmessage = ({ data: { id, state, shorter } }) => {
    try {
      const phases: Phase[] = [];
      postMessage({ id, path: solve(state, phases, shorter), phases });
    } catch (e) {
      postMessage({
        id,
        error: (e as Error).message,
        cells: (e as { cells?: number[] }).cells,
      });
    }
  };
} catch {
  postMessage({ error: "求解器初始化失败" });
}
