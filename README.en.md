<a id="top"></a>

# WorkNotebook

[简体中文](README.md) ｜ **English**

An offline task manager for Windows. Organize tasks by deadline, log daily progress, and turn your notes into a weekly report.

[Download for Windows x64](https://github.com/kiraido/WorkNotebook/releases/latest) · [User guide in Chinese](docs/使用说明.txt) · [MIT License](LICENSE)

![WorkNotebook task list with sample data](docs/preview.png)

## Quick start

WorkNotebook runs on Windows 10 and 11 (x64). The app interface is in Simplified Chinese. The instructions below include the labels you’ll see on screen.

1. Open **Releases** and download the Windows ZIP whose name starts with `WorkNotebook-`.
2. Extract the entire ZIP, then double-click **工作笔记本.exe**. Keep the other files and folders alongside it.
3. Click the dashed **＋** below the list, type a task and press **Enter**. To add a deadline first, click **截止时间** and enter a number of hours or days, or pick a date and time.

The Windows build is unsigned. To verify the download, run `Get-FileHash` on the ZIP in PowerShell and compare the SHA-256 hash with the one in the release notes.

## Workflow progress and batch actions in 1.8.0

- Click a counter such as `1/3` to open the workflow. The amber badge shows how long the current wait has lasted. Partial confirmations keep the clock running. Older records without a reliable start time show only **跟进中**.
- **周报** groups results by completion date, includes progress entries and daily notes from the selected week, and highlights carryovers. The open list shows tasks recorded by the end of that week that are still open today. Later completions appear separately. Task notes stay private.
- Right-click a task and choose **更多操作 → 复制为新任务**. The new task goes on the selected day with its title, category, tags, notes and workflow. Steps and confirmations start fresh. History, deadlines, reminders, pins and repeat schedules stay with the original. **复制任务内容** still copies text to the clipboard.
- Click **批量** to select rows or all filtered open tasks. Add, remove or clear tags, change or clear deadlines for this occurrence, or change status. Workflow tasks skip bulk status changes. Press Esc to leave selection mode. Copies and batch edits can be undone for six seconds.

## Quick entry below open tasks in 1.7.9

Click the dashed **＋** below open tasks or press `/` to type in place. Press Enter to add tasks in succession. Click **添加** to submit and collapse the row. Press Esc, click × or click blank space to collapse it. Unsubmitted text, tags and the deadline stay in that day's local draft.

Clicking the heading or blank space no longer opens a new task. Choose **新增任务** for more options or **补记** to log completed work.

## Task list layout in 1.7.8

Task names, tags and follow-up status share a line. Small colored dots mark the weekday of each record. Deadlines align on the right or move below the title in narrow windows. Click the clock to set a deadline. Task order and the data format are unchanged.

Press `/` for quick entry or `Ctrl + F` to search. Click the × next to the funnel to clear filters.

## Subtle transitions in 1.7.7

Buttons, checkmarks, menus and the sidebar give brief visual feedback. Switching lists or advancing a workflow highlights the affected count or status. The app keeps static cues and skips animations when your system requests reduced motion.

## Parallel waits in 1.7.6

In **子任务流程**, choose **＋ 并行等待** between two steps. Enter a person and the result you need on each branch. Add more branches as needed.

Once the previous step is complete, choose **确认完成** for each response in any order, then **保存流程** to save. With one of two confirmed, progress reads 1/2 and the task stays in Follow-ups. The next action opens only when every branch is confirmed. You can undo individual confirmations until you complete that action.

For bulk entry, place consecutive `等待|Name|Event` lines between actions. Confirmation times are stored locally. PNG exports show the branches and progress. Confirmations are manual. The app does not contact other people.

Existing tasks and single waits work as before. Once you save a parallel workflow, use version 1.7.6 or later to open the data or restore its backup.

![One of two parallel conditions confirmed](docs/parallel.png)

## Compact task menu in 1.7.5

Right-click a task or click **•••**. A standard open task has seven top-level actions. Hover over or click **截止与延期** for deadlines and postponements. Choose **更多操作** for tags, pinning, ordering, copying and deletion. In narrow windows, use **返回** to go back.

Navigate with ↑ and ↓. Press → to enter a submenu and ← or Esc to return. Quick entry uses a single thin border on click and a distinct keyboard focus indicator when using Tab.

[View the menu](docs/menu.png)

## Task list colors in 1.7.4

The list and sidebar have a solid white background. Blue marks all open tasks, teal the selected day, amber follow-ups and green completed tasks. Overdue items retain their red text label. Dots beside record dates are tinted by weekday. Hover over a date for the full date and weekday. Colors do not affect sorting.

## Interactive workflow and timeline in 1.7.3

Right-click a task and choose **子任务流程**. Read the [sample diagram](docs/flow.png) from left to right. Boxes are your actions. An arrow shows who you are waiting for above the line and what you need below it. Leave both fields blank to continue immediately. Steps stay inside their parent task.

1. Type inside each box and directly above and below the arrows. Press Enter to move to the next box or click **＋** on the right to add one. Choose **逐行添加** to paste one per line. Insert a line such as `等待|Review team|Approval` between two actions to define a wait.
2. Choose **完成这一步** to finish the current action. A pending condition moves the task into **跟进中**. When you hear back, choose **确认条件已满足** to unlock the next action. Confirmation is manual and local.
3. Choose **保存流程** to save changes. Finishing the last step closes the task. Use **退回上一步** to undo an advance. Recurrences retain the diagram and start with fresh progress.

**导出长图** exports the whole workflow as a PNG. Check names and events before sharing it.

Open **处理时间线** to see saved activity in chronological order. Jump to the earliest or latest entry, expand long notes, or type directly in the rightmost card and choose **保存进展**. Legacy tasks keep their original date without an invented timestamp.

## Color tags in 1.7.1

- Click **标签** in quick entry or select multiple tags in task details. Presets include urgent, important, hazards, residential services, and general. Press Enter to add a custom tag of up to 20 characters.
- Tags appear beside each title. Click them or right-click the task and select **更多操作 → 编辑标签** to edit. A plus count indicates more than three tags.
- Combine a tag with category and deadline filters. Tags preserve task ordering and carry over to the next occurrence of recurring tasks.

## Categories and follow-ups in 1.7.0

- **Categories** — Enter or select a category when editing a task. Use the filter button to narrow the list by category and deadline together.
- **Follow-ups (跟进中)** — Right-click a task without a workflow to mark it for follow-up. It stays in **全部待办** (all open tasks) and also appears in the follow-up view. Unchecking a completed task restores its previous status.
- **Task notes (任务备注)** — Keep contacts and requirements with each task. Use **日备注** for notes about the day as a whole.
- **Activity timeline (处理时间线)** — Click the history icon at the end of a row to add a progress update. WorkNotebook timestamps changes to status, deadlines, and categories. Existing tasks keep their original dates, and their history starts with the first change after the upgrade.
- **Search and weekly reports** — Search categories, task notes, and progress updates. Weekly reports include progress entries you wrote during the week. Task note text stays out of the report by default.

![A task timeline showing a status change and a progress update](docs/timeline.png)

## Reminders and recurring tasks

- **Reminders** — Choose a reminder at the deadline, 30 minutes or an hour before it, or set a custom lead time in minutes. Click the bell to review reminders. Desktop alerts work while the app is open or minimized. When you reopen it, missed reminders appear for unfinished tasks.
- **Pinning** — Choose **更多操作 → 置顶任务** to keep a task at the top of the list. The pin in the top toolbar keeps the entire window above other windows.
- **Postponing** — Choose **截止与延期** to postpone a task by one hour, three hours, one day, or a custom interval. The interval starts at the original deadline or the current time, whichever is later. Only the current occurrence changes.
- **Recurring tasks** — Repeat daily, weekly, or monthly. A task scheduled for the 31st falls on the last day of shorter months and returns to the 31st when possible. To stop a series, edit its latest occurrence and choose **不重复**.
- **Automatic backups** — Local backups include tasks, notes, and drafts for the last 30 calendar days. Open **备份与恢复** to preview a backup, fill in missing days, or restore a full snapshot. The app saves a copy of your current records before a full restore.

## Everyday use

- **Plan your day** — Pinned and unpinned tasks are sorted separately by deadline, with overdue tasks first in each group. **今日安排** shows open tasks recorded today or due today.
- **Reorder tasks** — Drag the six-dot handle, open **更多操作** and choose **上移** or **下移**, or press `Alt + ↑` or `Alt + ↓`. Tasks must share the same pin status and deadline. Tasks without deadlines form a separate group.
- **Track progress** — Daily notes and quick-entry drafts are saved by date. Browse completed tasks by day, or use **撤销** to undo a recent action.
- **Find and summarize** — Press `Ctrl + F` to search. Click **周报** to review, copy, or export a summary of the selected week.
- **Transfer records** — Open **侧栏** at the top left, then **备份与恢复** to export or import a JSON file. Imports skip dates that already contain records.

## Data and privacy

WorkNotebook stores records in your local Windows user profile and requires no account. Sharing the application folder does not include your notes.

Before switching computers, submit any drafts you want to keep, export a JSON backup, then import it on the new computer. Manual exports exclude unsubmitted drafts. Automatic local backups include them.

Backup files contain plain text, and desktop reminders display task text. Keep personal backups and user profiles out of the repository.

## Development and testing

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
python tests/test_parallel.py
python tests/test_menu.py
python tests/test_motion.py
python tests/test_layout.py
python tests/test_add_row.py
node --test tests/planning.test.js tests/trail.test.js tests/flow.test.js
```

To build the portable Windows ZIP on Windows x64, use Python 3.10 or later. The build script downloads and verifies a pinned official Electron release. To use an official ZIP you already downloaded, pass its path as the first argument. The output goes to `dist/`.

```powershell
python scripts/build_windows.py
```

## Component licenses

The Windows package includes the license notices for Electron, Chromium, and their components.

[Back to top](#top) · [简体中文](README.md)
