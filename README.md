# 魔方还原助手 / Cube Assistant

简体中文离线网页，第①阶段仅支持二阶和三阶。双击构建后的 `dist/index.html` 即可使用，需支持 WebGL 2 和 Blob Worker 的现代浏览器。无需服务器，刷新后不保留状态。

Offline Simplified Chinese solver for 2×2 and 3×3 cubes. Open the built `dist/index.html` directly in a modern browser with WebGL 2 and Blob Worker support. State is kept in memory only.

## 开发 / Development

使用 Node.js 22.12+ 或 24 和 npm。首次安装依赖需要联网。
Use Node.js 22.12+ or 24 and npm. Initial package installation requires network access.

```sh
npm ci
npm run dev
npm test
npm run build
```

## 使用 / Usage

白下、蓝前、黄上、绿后、橙左、红右。清空后选择颜色并点按贴纸，或随机打乱。点击开始求解，空格播放或暂停，左右键单步。暂停时先完成当前转动。二阶以六面同色为复原。

Hold white down and blue in front, with yellow up, green behind, orange left and red right. Clear and paint stickers or shuffle, then solve. Space toggles playback at turn boundaries. Arrow keys step backward and forward. A 2×2 solution may end in any whole-cube orientation.

## 结构 / Architecture

- `src/core` 无 DOM 的 URFDLB 贴纸模型、校验、二阶 IDA* 与三阶 cubejs。Pure sticker model, validation and solvers.
- `src/workers` 内联求解线程。取消或超过 5 秒后重建。Inline worker restarted on cancellation or solve timeout.
- `src/render` 和 `src/ui` 根据逻辑快照渲染和播放。Three.js presentation and snapshot playback.
- `tests` 对每阶随机打乱 100 次并回放解法。Tests replay 100 random solves per size.

MIT. See [third-party notices](THIRD_PARTY_LICENSES.md).
