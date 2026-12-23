# 工作笔记本 · WorkNotebook

一个离线使用的 Windows 桌面任务清单。把待办按期限排好，按天记下处理进展，到周末直接汇总工作记录。

[下载 Windows 64 位免安装版](https://github.com/kiraido/WorkNotebook/releases/latest) · [使用说明](docs/使用说明.txt) · [MIT 许可](LICENSE)

![工作笔记本任务清单，使用演示数据](docs/preview.png)

## 快速开始

1. 在 Releases 中下载文件名以 `WorkNotebook-` 开头的 Windows ZIP。
2. 将压缩包完整解压到常用文件夹，双击 **工作笔记本.exe**。请保留同目录的运行组件。
3. 输入任务后按回车。若需指定期限，先点“截止时间”，可填相对时间或选择具体日期。

适用于 Windows 10 / 11 x64。发行包尚未做数字签名。可以用 PowerShell 的 `Get-FileHash` 与发行说明里的 SHA-256 核对。

## 日常使用

- **安排工作**　全部待办按期限排序，逾期优先。切换到今日安排，可查看当天记录或截止的任务。
- **调整顺序**　拖动六点手柄、右键选择上移或下移，或按 `Alt + ↑ / ↓`。只在截止时间相同的待办之间移动，无期限任务单独成组。
- **记录进展**　按日保存备注和快捷输入草稿。已完成任务可按日期回看，误操作后可撤销。
- **查找和汇总**　`Ctrl + F` 打开检索。周报汇总所选周的任务和备注，支持复制与导出。
- **备份与恢复**　左上角展开侧栏，可导出 JSON。恢复时跳过已有记录的日期。

## 数据与隐私

笔记保存在本机 Windows 用户目录。应用不需要注册账号。分享程序目录不会附带笔记。换电脑前应先提交草稿、导出备份，再在新电脑恢复。备份是明文文件，不含未提交的草稿。请勿将个人备份或用户配置提交到仓库。

## 开发与测试

`src/` 是 Electron 应用目录。`main.js` 负责桌面窗口和文件导出，`preload.js` 暴露有限的桌面接口，`records.js` 处理数据和备份，`renderer.js` 负责交互。

在仓库根目录运行下列命令。开发预览需要 Node.js 和 npm，使用单独的本地测试目录。

```powershell
npx --yes electron@45.7.0 ./src --user-data-dir="$PWD/.dev-profile"
```

回归测试需要 Python 3.10 以上和已安装的 Microsoft Edge。测试会创建临时浏览器上下文并写入合成数据。

```powershell
python -m pip install playwright
python tests/test_tasks.py
```

在 Windows x64 上构建免安装包只需要 Python 3.10 以上。构建脚本会下载并校验固定版本的 Electron 官方运行环境。也可将本地官方 ZIP 路径作为首个参数传入。输出位于 `dist/`。

```powershell
python scripts/build_windows.py
```

## 来源和许可

本项目基于 Work Notebook 1.0.0 继续开发。原项目清单标注作者为 **19807**、许可证为 **MIT**，本仓库沿用 [MIT](LICENSE)。Electron、Chromium 及其组件的许可随 Windows 发行包提供。
