## 魔方还原助手

支持二至六阶魔方，可离线使用。默认白下、蓝前。

本版新增填色纠错预览、六面照片统一识别、多层合并、跟做循环与中文播报。支持各阶独立进度、JSON 备份分享和深色模式。纠错和照片匹配结果请对照实物确认。

| 文件 | 适用设备 |
| --- | --- |
| `CubeAssistant-Windows-x64.exe` | Windows 64 位便携版，免安装 |
| `CubeAssistant-Android.apk` | Android 正式签名版 |
| `index.html` | 离线网页版，下载后用浏览器打开 |
| `SHA256SUMS.txt` | 上述三个文件的 SHA-256 校验值 |

### Windows 安全提示

请从 [项目官方发布页](https://github.com/zhakiNg0512/CubeSolver/releases) 下载。Windows 版暂未使用受信任的代码签名证书，系统可能显示“未知发布者”或 SmartScreen 提示。文件属性中的作者名 `zhakiNg0512` 仅供识别。无需关闭安全防护，也可以直接使用离线网页版。

### 如何校验下载文件

在下载文件夹中打开 PowerShell，运行以下命令。校验其他文件时替换文件名即可。

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\CubeAssistant-Windows-x64.exe | Select-Object -ExpandProperty Hash
```

将输出的 64 位十六进制值与同一版本 `SHA256SUMS.txt` 中对应文件名的值逐位比较，字母大小写不限。若不一致，请勿运行。校验值可确认内容与发布文件一致，不能替代发布者签名。
