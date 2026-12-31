"""Build the x64 Windows ZIP from an authenticated Electron distribution."""
import ctypes
import hashlib
import json
import shutil
import struct
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "src"
VERSION = json.loads((APP / "package.json").read_text("utf-8"))["version"]
ELECTRON = "45.7.0"
ARCHIVE = f"electron-v{ELECTRON}-win32-x64.zip"
URL = f"https://github.com/electron/electron/releases/download/v{ELECTRON}/{ARCHIVE}"
CHECKSUM = "911cf1d9f6f0af55971f53a3e316b5c22706eaba6c54095f976446932c3cfd82"
FILES = (
    "flow.js", "flow-chart.js", "tags.js", "tracking.js","trail.js","vault.js","schedule.js","services.js","reminder.html","reminder.js",
    "app.css", "workspace.css", "main.js", "notebook.html", "notebook.ico", "notebook.svg",
    "package.json", "preload.js", "task-order.js", "task-edit.js", "records.js",
    "calendar-view.js", "task-menu.js", "task-editor.js", "task-list.js", "task-tools.js", "renderer.js",
)
RUNTIME = (
    "chrome_100_percent.pak", "chrome_200_percent.pak", "d3dcompiler_47.dll",
    "dxcompiler.dll", "electron_wer.dll", "ffmpeg.dll", "icudtl.dat", "LICENSE",
    "LICENSES.chromium.html", "resources.pak", "snapshot_blob.bin",
    "v8_context_snapshot.bin", "version", "vk_swiftshader_icd.json",
    "vk_swiftshader.dll", "vulkan-1.dll", "locales/zh-CN.pak",
    "locales/zh-TW.pak", "locales/en-US.pak",
)


def digest(path):
    sha = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            sha.update(block)
    return sha.hexdigest()


def apply_icon(executable):
    """Set the app icon on the freshly extracted, pinned Electron build."""
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    ptr = ctypes.c_void_p
    begin = kernel.BeginUpdateResourceW
    begin.argtypes = (ctypes.c_wchar_p, ctypes.c_int)
    begin.restype = ptr
    write = kernel.UpdateResourceW
    write.argtypes = (ptr, ptr, ptr, ctypes.c_ushort, ctypes.c_char_p, ctypes.c_uint)
    finish = kernel.EndUpdateResourceW
    finish.argtypes = (ptr, ctypes.c_int)
    ico = (APP / "notebook.ico").read_bytes()
    reserved, kind, count = struct.unpack_from("<HHH", ico)
    if reserved or kind != 1 or not 0 < count <= 256:
        raise ValueError("Invalid ICO header")
    handle = begin(str(executable), 0)
    if not handle:
        raise ctypes.WinError(ctypes.get_last_error())

    def resource(kind, number, content):
        # The pinned Windows build uses US English and icon group 1.
        if not write(handle, kind, number, 1033, content, len(content)):
            raise ctypes.WinError(ctypes.get_last_error())

    complete = False
    try:
        group = bytearray(ico[:6])
        for i in range(count):
            pos = 6 + 16 * i
            length, offset = struct.unpack_from("<II", ico, pos + 8)
            if not length or offset + length > len(ico):
                raise ValueError("Invalid ICO image size")
            resource(3, i + 1, ico[offset:offset + length])
            group.extend(ico[pos:pos + 12] + struct.pack("<H", i + 1))
        resource(14, 1, bytes(group))
        complete = True
    finally:
        if not finish(handle, not complete):
            raise ctypes.WinError(ctypes.get_last_error())


def build(tmp):
    archive = Path(sys.argv[1]) if len(sys.argv) > 1 else tmp / ARCHIVE
    if len(sys.argv) == 1:
        with urllib.request.urlopen(URL, timeout=120) as response, archive.open("wb") as out:
            shutil.copyfileobj(response, out)
    if digest(archive) != CHECKSUM:
        raise ValueError("Electron ZIP checksum mismatch")

    folder = tmp / "工作笔记本"
    folder.mkdir()
    exe = folder / "工作笔记本.exe"
    with zipfile.ZipFile(archive) as src:
        for name in RUNTIME:
            src.extract(name, folder)
        with src.open("electron.exe") as stream, exe.open("wb") as out:
            shutil.copyfileobj(stream, out)
    apply_icon(exe)
    target = folder / "resources" / "app"
    target.mkdir(parents=True)
    for name in FILES:
        shutil.copyfile(APP / name, target / name)
    shutil.copyfile(ROOT / "LICENSE", folder / "LICENSE.WorkNotebook.txt")
    shutil.copyfile(ROOT / "docs" / "使用说明.txt", folder / "使用说明.txt")

    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    filename = f"WorkNotebook-{VERSION}-win-x64.zip"
    artifact = tmp / filename
    with zipfile.ZipFile(artifact, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as pkg:
        for file in sorted(folder.rglob("*")):
            if file.is_file():
                pkg.write(file, file.relative_to(tmp))
    with zipfile.ZipFile(artifact) as pkg:
        if pkg.testzip():
            raise ValueError("Archive verification failed")
    artifact.replace(dist / filename)
    print(filename, digest(dist / filename))


if __name__ == "__main__":
    if sys.platform != "win32":
        raise SystemExit("Windows is required for setting the executable icon.")
    with tempfile.TemporaryDirectory(dir=ROOT) as path:
        build(Path(path))
