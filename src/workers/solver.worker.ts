import { init, solve } from "../core/solver";
try {
  init();
  postMessage({ ready: true });
  self.onmessage = ({ data: { id, state } }) => {
    try {
      postMessage({ id, path: solve(state) });
    } catch (e) {
      postMessage({ id, error: (e as Error).message });
    }
  };
} catch {
  postMessage({ error: "求解器初始化失败" });
}
