# 工作笔记本 · WorkNotebook

[简体中文](#简体中文) · [English](#english) · [下载 / Download for Windows x64](https://github.com/kiraido/WorkNotebook/releases/latest) · [MIT License](LICENSE)

离线使用的 Windows 桌面任务清单。按期限安排任务，记录每天的进展，一键汇总周报。

An offline task manager for Windows. Organize tasks by deadline, log daily progress, and turn your notes into a weekly report.

![工作笔记本任务清单 · WorkNotebook task list with sample data](docs/preview.png)

## 简体中文

[下载免安装版](https://github.com/kiraido/WorkNotebook/releases/latest) · [使用说明](docs/使用说明.txt) · [切换到英文 / English](#english)

### 快速开始

1. 在 Releases 中下载文件名以 `WorkNotebook-` 开头的 Windows ZIP。
2. 将压缩包完整解压到常用文件夹，双击 **工作笔记本.exe**。请保留同目录的运行组件。
3. 输入任务后按回车。若需指定期限，先点“截止时间”，可填相对时间或选择具体日期。

适用于 Windows 10 / 11 x64。发行包尚未做数字签名。可以用 PowerShell 的 `Get-FileHash` 与发行说明里的 SHA-256 核对。

### 1.7.5 · 精简任务菜单

右键任务或点行尾「•••」打开菜单。普通待办有七个一级入口，有流程的任务可直接推进当前步骤。悬停或点击「截止与延期」可设置期限、快捷延期或自定义时长。在「更多操作」里可以编辑标签、置顶、调序、复制或删除。窄窗口可点「返回」。

用方向键上下选择，按 → 展开子菜单，按 ← 或 Esc 返回。鼠标点击快速输入框时只显示单层细边，按 Tab 切换时保留键盘焦点提示。

![截止与延期 · Deadline options](docs/menu.png)

### 1.7.4 · 清单配色

清单和侧栏使用纯白背景。蓝色、湖青色、琥珀色和绿色分别标记全部待办、当日安排、跟进中和已完成。逾期任务保留红色文字提示。记录日期按星期配色，悬停可查看完整日期和星期。颜色不影响排序。

### 1.7.3 · 直接编辑流程图与查看时间线

右键任务，选择「子任务流程」。从左到右，方框是自己要做的事，箭头上方写等谁，下方写等什么。无需等待时留空即可。子任务只在这项任务里显示。

1. 直接点方框写步骤，点箭头上方和下方填写等待人和事件。按回车可跳到下一个方框，点最右侧的「＋」可继续添加。也可以点「逐行添加」，每行写一步，在两步之间插入一行 `等待｜项目组｜审批通过`。
2. 点「完成这一步」。遇到等待条件，主任务进入「跟进中」。得知结果后，点「确认条件已满足」开放下一步。程序不会自动查询对方进度。
3. 点「保存流程」写入更改。最后一步完成后，主任务自动完成。误操作可用「退回上一步」。重复任务的新一期保留流程，进度从头开始。

「导出长图」会把完整流程保存为 PNG，包含等待人和事件。分享前请核对内容。

打开「处理时间线」可从左到右查看已保存的记录。点「最早」「最新」跳转，长记录可展开。在最右侧的「新增进展」里输入内容，点「保存进展」。旧记录只有日期时，时间线保留原日期。

![虚构示例 · Sample workflow](docs/flow.png)

### 1.7.1 · 彩色标签

- 快捷输入时点「标签」，或在任务详情中多选紧急、重要、隐患、家客、综合。自定义名称最多 20 个字符，回车添加。
- 标签紧跟在任务名右侧，点标签或右键选择「更多操作 → 编辑标签」可修改。超过三个时点开查看全部。
- 筛选面板支持按标签、分类和期限组合查看。标签不改变排序，重复任务的下一期沿用已有标签。

### 1.7.0 · 分类与跟进

- **任务分类**　在编辑窗口输入或选用分类。通过清单右侧的筛选按钮组合查看分类和期限。
- **跟进中**　没有流程的任务可右键切换跟进状态。跟进中仍计入待办，也可单独查看。勾选后归入已完成，取消勾选可回到原状态。
- **任务备注**　单独记录每项任务的联系人和要求。回看每日工作可使用“日备注”。
- **处理时间线**　点击行尾的时间线图标追加进展。系统按操作时间记录状态、期限、分类等变更。旧任务保留原记录日期，从升级后开始记录变更。
- **检索与周报**　支持搜索分类、任务备注和进展。周报汇总本周手动填写的进展，不自动带入任务备注正文。

![处理时间线示例](docs/timeline.png)

### 提醒与重复任务

- **到期提醒**　编辑任务时选择截止时、提前 30 分钟、提前 1 小时或自定义分钟数。点击铃铛查看提醒。程序运行或最小化时会显示桌面弹窗，退出后暂停，重开时补发未完成任务的提醒。
- **任务置顶**　右键选择「更多操作 → 置顶任务」，重要事项排在待办前面。窗口置顶仍由顶部图钉控制。
- **一键延期**　右键打开「截止与延期」，选择延期 1 小时、3 小时、1 天或自定义时长。按原截止时间和当前时间中较晚者计算，仅延期本次。
- **重复任务**　每日、每周、每月自动续建。月底遇到较短月份会取月末，之后回到原日期。编辑最新一项可停止重复。
- **本机备份**　每天自动保存任务、备注和草稿，保留近 30 个自然日。在“备份与恢复”中预览、补入或整份恢复。整份恢复前会先存档。

### 日常使用

- **安排工作**　置顶和普通待办分别按期限排序，逾期优先。切换到今日安排，可查看当天记录或截止的任务。
- **调整顺序**　拖动六点手柄、右键在「更多操作」中选择上移或下移，或按 `Alt + ↑ / ↓`。只在置顶状态与截止时间相同的待办之间移动，无期限任务单独成组。
- **记录进展**　按日保存备注和快捷输入草稿。已完成任务可按日期回看，误操作后可撤销。
- **查找和汇总**　`Ctrl + F` 打开检索。周报汇总所选周的任务和备注，支持复制与导出。
- **备份与恢复**　左上角展开侧栏，可导出 JSON。导入 JSON 时会跳过已有记录的日期。

### 数据与隐私

笔记保存在本机 Windows 用户目录。应用不需要注册账号。分享程序目录不会附带笔记。换电脑前应先提交草稿、导出备份，再在新电脑恢复。备份为明文文件。手动导出不含未提交的草稿，本机自动备份含草稿。提醒弹窗会显示任务文字。请勿将个人备份或用户配置提交到仓库。

### 开发与测试

`src/` 是 Electron 应用目录。`main.js` 负责桌面窗口和文件导出，`preload.js` 暴露有限的桌面接口，`records.js` 处理数据和备份，`renderer.js` 负责交互。`schedule.js` 计算重复周期和提醒时间，`services.js` 提供任务设置和备份界面，`vault.js` 管理本机备份文件，`trail.js` 和 `tracking.js` 处理任务分类、状态及进展记录。

在仓库根目录运行下列命令。开发预览需要 Node.js 和 npm，使用单独的本地测试目录。

```powershell
npx --yes electron@45.7.0 ./src --user-data-dir="$PWD/.dev-profile"
```

回归测试需要 Python 3.10 以上、Microsoft Edge 和 Node.js。测试会创建临时浏览器上下文并写入合成数据。

```powershell
python -m pip install playwright
python tests/test_tasks.py
python tests/test_planning.py
python tests/test_tracking.py
python tests/test_tags.py
python tests/test_flow.py
python tests/test_menu.py
node --test tests/planning.test.js tests/trail.test.js tests/flow.test.js
```

在 Windows x64 上构建免安装包只需要 Python 3.10 以上。构建脚本会下载并校验固定版本的 Electron 官方运行环境。也可将本地官方 ZIP 路径作为首个参数传入。输出位于 `dist/`。

```powershell
python scripts/build_windows.py
```

### 组件许可

Electron、Chromium 及其组件的许可随 Windows 发行包提供。

---

## English

[Download the Windows ZIP](https://github.com/kiraido/WorkNotebook/releases/latest) · [User guide in Chinese](docs/使用说明.txt) · [简体中文](#简体中文)

### Quick start

WorkNotebook runs on Windows 10 and 11 (x64). The app interface is in Simplified Chinese. The instructions below include the labels you’ll see on screen.

1. Open **Releases** and download the Windows ZIP whose name starts with `WorkNotebook-`.
2. Extract the entire ZIP, then double-click **工作笔记本.exe**. Keep the other files and folders alongside it.
3. Type a task and press **Enter**. To add a deadline first, click **截止时间** and enter a number of hours or days, or pick a date and time.

The Windows build is unsigned. To verify the download, run `Get-FileHash` on the ZIP in PowerShell and compare the SHA-256 hash with the one in the release notes.

### Compact task menu in 1.7.5

Right-click a task or click **•••**. A standard open task has seven top-level actions. Hover over or click **截止与延期** for deadlines and postponements. Choose **更多操作** for tags, pinning, ordering, copying and deletion. In narrow windows, use **返回** to go back.

Navigate with ↑ and ↓. Press → to enter a submenu and ← or Esc to return. Quick entry uses a single thin border on click and a distinct keyboard focus indicator when using Tab.

[View the menu](docs/menu.png)

### Task list colors in 1.7.4

The list and sidebar have a solid white background. Blue marks all open tasks, teal the selected day, amber follow-ups and green completed tasks. Overdue items retain their red text label. Record dates are tinted by weekday. Hover over a date for the full date and weekday. Colors do not affect sorting.

### Interactive workflow and timeline in 1.7.3

Right-click a task and choose **子任务流程**. Read the [sample diagram](docs/flow.png) from left to right. Boxes are your actions. An arrow shows who you are waiting for above the line and what you need below it. Leave both fields blank to continue immediately. Steps stay inside their parent task.

1. Type inside each box and directly above and below the arrows. Press Enter to move to the next box or click **＋** on the right to add one. Choose **逐行添加** to paste one per line. Insert a line such as `等待|Review team|Approval` between two actions to define a wait.
2. Choose **完成这一步** to finish the current action. A pending condition moves the task into **跟进中**. When you hear back, choose **确认条件已满足** to unlock the next action. Confirmation is manual and local.
3. Choose **保存流程** to save changes. Finishing the last step closes the task. Use **退回上一步** to undo an advance. Recurrences retain the diagram and start with fresh progress.

**导出长图** exports the whole workflow as a PNG. Check names and events before sharing it.

Open **处理时间线** to see saved activity in chronological order. Jump to the earliest or latest entry, expand long notes, or type directly in the rightmost card and choose **保存进展**. Legacy tasks keep their original date without an invented timestamp.

### Color tags in 1.7.1

- Click **标签** in quick entry or select multiple tags in task details. Presets include urgent, important, hazards, residential services, and general. Press Enter to add a custom tag of up to 20 characters.
- Tags appear beside each title. Click them or right-click the task and select **更多操作 → 编辑标签** to edit. A plus count indicates more than three tags.
- Combine a tag with category and deadline filters. Tags preserve task ordering and carry over to the next occurrence of recurring tasks.

### Categories and follow-ups in 1.7.0

- **Categories** — Enter or select a category when editing a task. Use the filter button to narrow the list by category and deadline together.
- **Follow-ups (跟进中)** — Right-click a task without a workflow to mark it for follow-up. It stays in **全部待办** (all open tasks) and also appears in the follow-up view. Unchecking a completed task restores its previous status.
- **Task notes (任务备注)** — Keep contacts and requirements with each task. Use **日备注** for notes about the day as a whole.
- **Activity timeline (处理时间线)** — Click the history icon at the end of a row to add a progress update. WorkNotebook timestamps changes to status, deadlines, and categories. Existing tasks keep their original dates, and their history starts with the first change after the upgrade.
- **Search and weekly reports** — Search categories, task notes, and progress updates. Weekly reports include progress entries you wrote during the week. Task note text stays out of the report by default.

![A task timeline showing a status change and a progress update](docs/timeline.png)

### Reminders and recurring tasks

- **Reminders** — Choose a reminder at the deadline, 30 minutes or an hour before it, or set a custom lead time in minutes. Click the bell to review reminders. Desktop alerts work while the app is open or minimized. When you reopen it, missed reminders appear for unfinished tasks.
- **Pinning** — Choose **更多操作 → 置顶任务** to keep a task at the top of the list. The pin in the top toolbar keeps the entire window above other windows.
- **Postponing** — Choose **截止与延期** to postpone a task by one hour, three hours, one day, or a custom interval. The interval starts at the original deadline or the current time, whichever is later. Only the current occurrence changes.
- **Recurring tasks** — Repeat daily, weekly, or monthly. A task scheduled for the 31st falls on the last day of shorter months and returns to the 31st when possible. To stop a series, edit its latest occurrence and choose **不重复**.
- **Automatic backups** — Local backups include tasks, notes, and drafts for the last 30 calendar days. Open **备份与恢复** to preview a backup, fill in missing days, or restore a full snapshot. The app saves a copy of your current records before a full restore.

### Everyday use

- **Plan your day** — Pinned and unpinned tasks are sorted separately by deadline, with overdue tasks first in each group. **今日安排** shows open tasks recorded today or due today.
- **Reorder tasks** — Drag the six-dot handle, open **更多操作** and choose **上移** or **下移**, or press `Alt + ↑` or `Alt + ↓`. Tasks must share the same pin status and deadline. Tasks without deadlines form a separate group.
- **Track progress** — Daily notes and quick-entry drafts are saved by date. Browse completed tasks by day, or use **撤销** to undo a recent action.
- **Find and summarize** — Press `Ctrl + F` to search. Click **周报** to review, copy, or export a summary of the selected week.
- **Transfer records** — Open **侧栏** at the top left, then **备份与恢复** to export or import a JSON file. Imports skip dates that already contain records.

### Data and privacy

WorkNotebook stores records in your local Windows user profile and requires no account. Sharing the application folder does not include your notes.

Before switching computers, submit any drafts you want to keep, export a JSON backup, then import it on the new computer. Manual exports exclude unsubmitted drafts. Automatic local backups include them.

Backup files contain plain text, and desktop reminders display task text. Keep personal backups and user profiles out of the repository.

### Development and testing

The Electron application lives in `src/`.

| Files | Responsibility |
| --- | --- |
| `main.js`, `preload.js` | Manage desktop windows, export files, and expose a limited desktop API. |
| `records.js`, `vault.js` | Store records, validate imports, and manage local backup files. |
| `renderer.js`, `services.js` | Handle the task list, settings, and backup interface. |
| `schedule.js` | Calculate repeat dates and reminder times. |
| `trail.js`, `tracking.js` | Track categories, status changes, and progress entries. |

Run the following commands from the repository root in PowerShell. The development preview requires Node.js and npm and uses a separate local profile.

```powershell
npx --yes electron@45.7.0 ./src --user-data-dir="$PWD/.dev-profile"
```

The regression tests require Python 3.10 or later, Microsoft Edge, and Node.js. Browser tests use temporary browser contexts and sample records.

```powershell
python -m pip install playwright
python tests/test_tasks.py
python tests/test_planning.py
python tests/test_tracking.py
python tests/test_tags.py
python tests/test_flow.py
python tests/test_menu.py
node --test tests/planning.test.js tests/trail.test.js tests/flow.test.js
```

To build the portable Windows ZIP on Windows x64, use Python 3.10 or later. The build script downloads and verifies a pinned official Electron release. To use an official ZIP you already downloaded, pass its path as the first argument. The output goes to `dist/`.

```powershell
python scripts/build_windows.py
```

### Component licenses

The Windows package includes the license notices for Electron, Chromium, and their components.

[Back to English](#english) · [返回中文版](#简体中文)
