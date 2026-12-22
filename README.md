# 魔方还原助手 / Cube Assistant

简体中文离线网页，支持二至六阶（第①至④阶段）。双击构建后的 `dist/index.html` 即可使用，需支持 WebGL 2 和 Blob Worker 的现代浏览器。无需服务器，自动在当前浏览器保存最近一次状态、配色和已完成的步骤。切换阶数会替换当前进度，移动文件或清除浏览器数据可能导致进度丢失。

Offline Simplified Chinese solver for 2×2 through 6×6 cubes. Open the built `dist/index.html` directly in a modern browser with WebGL 2 and Blob Worker support. The latest state, palette and step are saved in browser-local storage when available. Switching sizes replaces the current session.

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

### 高阶与跟做 / Larger cubes and guided practice

- 3D 与展开图共用贴纸数组。三阶、五阶的六个正中心固定。配色面板按方向设置六种颜色，默认白下蓝前。
- 前缀数字只表示一层。2R 表示从右数第二层顺时针转 90°，3U2 表示从上数第三层转 180°。始终正对指定面判断方向，拖动视角不会改变记号。
- 高阶求解先检查三步以内的短解，再按需校正翼棱奇偶性、分组还原中心、配对翼棱，最后按三阶求解。所有结果都在 Worker 中按原状态回放验证。没有最短步数保证，复杂六阶解法可能有数百步。
- 跟做时按亮色层操作，完成后点下一步。撤回一步会倒放上一动作。若实际动作不同，点“拧错了”输入实际动作，按提示手动拧回。没有摄像头检测。浏览器允许时请求屏幕常亮。
- Guided practice highlights the next slice. A prefix counts a single slice from the named face, e.g. 2R turns only the second slice from the right. Larger cubes use wing parity correction, center sorting and edge pairing, followed by a 3×3 solve. Solutions prioritize correctness over length.

## 结构 / Architecture

- `src/core` 无 DOM 的 URFDLB 贴纸模型、校验、二阶 IDA*、三阶 cubejs 和四至六阶降阶求解。Pure sticker model, validation and solvers.
- `src/workers` 内联求解线程。取消或超过 5 秒后重建。Inline worker restarted on cancellation or solve timeout.
- `src/render` 和 `src/ui` 根据逻辑快照渲染和播放。Three.js presentation and snapshot playback.
- `tests` 对每阶随机打乱 100 次并回放解法。Tests replay 100 random solves per size.

MIT. See [third-party notices](THIRD_PARTY_LICENSES.md).
