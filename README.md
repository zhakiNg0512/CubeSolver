# 魔方还原助手 / Cube Assistant

[下载最新版本](https://github.com/zhakiNg0512/CubeSolver/releases/latest) · [Windows 安全提示和 SHA-256 校验方法](.github/release-notes.md)

简体中文离线网页，支持二至六阶（第①至⑥阶段）。双击构建后的 `dist/index.html` 即可使用，需支持 WebGL 2 和 Blob Worker 的现代浏览器。无需服务器，自动在当前浏览器保存最近一次状态、配色和已完成的步骤。各阶独立保存最近的进度，移动文件或清除浏览器数据可能导致进度丢失。

Offline Simplified Chinese solver for 2×2 through 6×6 cubes. Open the built `dist/index.html` directly in a modern browser with WebGL 2 and Blob Worker support. The latest state, palette and step are saved in browser-local storage when available. Each size has its own auto-save slot.

## 1.6.0

- 用「擦除」腾出颜色余量，再点「检查魔方」。单次交换或角块轮换建议只说明规则允许，请先预览，对照实物后再应用。支持撤销。
- 拍照可逐面填入，或连续用「暂存并拍下一面」收集六面，统一识别后再确认。自动四角适合简洁背景，复杂背景请手动拖动。匹配度仅供参考。
- 四至六阶可选择「更少步数」。Rw 指从右数两层一起转，3Rw 指三层一起转。循环演示会回到本步开始状态。语音需要本机中文语音包。
- 进度菜单支持另存、恢复、删除、分享 JSON 和整库备份。导入会添加到记录列表，请点击记录恢复。文件包含配色、初始状态和解法，不含原图。
- 在设置中选择深色模式、省电渲染、触感反馈、全屏或自动视角。手动拖动锁定时会暂停自动切换。
- Run `npm run stress` for a seeded replay test of 1,000 cases per size.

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

## 照片识别 / Photo input

选择阶数。录入整只实物前先点「清空」，然后点「拍照或选择图片」。选择当前面，照着上边方向提示拍摄。上面的上边靠后面，下面的上边靠前面，四个侧面的上边都靠上面。尽量避免反光。可旋转图片，拖动四个蓝点对齐单面四角。每个格子对中心区域进行多点采样，使用本张照片的色彩分组与自定义配色匹配。

虚线格需要重点检查，其他格也可能误判。选方向颜色，点格子修正。点「按修正样本重新识别」可更新同色格。三阶和五阶正中心固定。确认前不会写入逻辑状态，确认后可整面撤销。原图不写入应用进度或上传。系统相机可能保留本地文件。

Capture one face at a time. Align the four corners and correct the proposed labels before applying. Photos are processed locally. Manual entry is always available.

## 原生应用 / Native builds

- Node.js 22.12+ 或 24，先运行 `npm ci`。Windows x64 运行 `npm run windows`，输出 `release/CubeAssistant-Windows-x64.exe`。便携版无需安装。没有证书时为未签名版本。
- Android 使用 JDK 21、Android SDK Platform 35、Build Tools 34.0.0 和 35.0.0。设置 JAVA_HOME、ANDROID_HOME，接受 SDK 许可。Windows 运行 `npm run android`，Linux/macOS 运行 `npm run android:sync && cd android && bash gradlew assembleDebug`。产物在 android/app/build/outputs/apk/debug/。本地调试签名仅用于测试，和正式签名不能相互覆盖安装。卸载前请留意本地进度。
- 手机返回键优先关闭弹窗、取消求解或停止播放、退出跟做、收起展开图，最后将应用置于后台。相机通过系统拍照界面调用。建议使用支持 WebGL 2 的近期 Android System WebView。
- Windows uses Electron portable. Android uses Capacitor with the system camera intent and hardware back handling. Both package the same offline web build.

## GitHub Actions 发布 / Releases

将源码（含 .github、android 和 Gradle wrapper）推送至 GitHub。仓库 Settings → Secrets and variables → Actions 添加以下 Repository secrets。不要提交密钥文件、密码或编码后的密钥。保管好正式签名文件及密码，未来升级需要同一把密钥。

| Secret | 用途 |
| --- | --- |
| ANDROID_KEYSTORE_BASE64 | Android 正式签名密钥库文件的 Base64 内容 |
| ANDROID_STORE_PASSWORD | 密钥库密码 |
| ANDROID_KEY_ALIAS | 签名别名 |
| ANDROID_KEY_PASSWORD | 私钥密码 |
| WINDOWS_CERT_BASE64 | 可选，Windows 代码签名 PFX 的 Base64 内容 |
| WINDOWS_CERT_PASSWORD | 可选，PFX 密码 |

推送版本标签（如 `v1.0.0`）触发 .github/workflows/release.yml。先测试，再并行构建 Windows 和 Android，验证 APK 签名后统一发布 EXE、APK、单文件 HTML。缺少 Android 签名信息时不发布。不要将真实密钥交给不可信的工作流。

Push a v-prefixed version tag after configuring Android signing secrets. Windows signing is optional. A release is created only after both platform builds succeed.
