"""Open the workshop using the Python already on the attendee's laptop."""

import argparse
import hashlib
import json
import os
import platform
import shutil
import subprocess
import sys
import tempfile
import urllib.request
import webbrowser
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TOOLS = ROOT / ".workshop-tools"
REPLAY = ROOT / "Start here.html"
WINDOWS = os.name == "nt"
BIN = ROOT / ".venv" / ("Scripts" if WINDOWS else "bin")
PYTHON = BIN / ("python.exe" if WINDOWS else "python")


def replay():
    if not REPLAY.is_file():
        raise SystemExit("Get the complete workshop folder from the presenter.")
    print("Recorded workshop. Explore the flies here:", REPLAY, flush=True)
    webbrowser.open(REPLAY.as_uri())


def installer():
    name = "uv.exe" if WINDOWS else "uv"
    local = TOOLS / name
    if local.is_file():
        return str(local)
    installed = shutil.which("uv")
    if installed:
        return installed
    machine = platform.machine().lower()
    machine = {"amd64": "x86_64", "aarch64": "arm64"}.get(machine, machine)
    wheels = json.loads((ROOT / "_internal/maze/launcher-wheels.json").read_text())
    key = platform.system() + "-" + machine
    if key not in wheels:
        raise RuntimeError("Live setup has no verified installer for " + key)
    url, expected = wheels[key]
    TOOLS.mkdir(exist_ok=True)
    print("Downloading the workshop installer (first launch only).", flush=True)
    with tempfile.TemporaryDirectory(dir=TOOLS) as tmp:
        wheel = Path(tmp) / "installer.whl"
        with (
            urllib.request.urlopen(url, timeout=30) as response,
            wheel.open("wb") as out,
        ):
            shutil.copyfileobj(response, out)
        if hashlib.sha256(wheel.read_bytes()).hexdigest() != expected:
            raise RuntimeError("The installer download did not pass its checksum.")
        with zipfile.ZipFile(wheel) as archive:
            member = next(
                n for n in archive.namelist() if n.endswith("/scripts/" + name)
            )
            binary = Path(tmp) / name
            with archive.open(member) as source, binary.open("wb") as out:
                shutil.copyfileobj(source, out)
            binary.chmod(0o755)
            os.replace(binary, local)
    return str(local)


def system_node_ready():
    node = shutil.which("node")
    if not node:
        return False
    try:
        version = subprocess.check_output([node, "--version"], text=True, timeout=5)
        return tuple(map(int, version.strip().lstrip("v").split(".")[:2])) >= (22, 18)
    except (OSError, ValueError, subprocess.SubprocessError):
        return False


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument(
        "--prepare", action="store_true", help="Install and test before the event."
    )
    args.add_argument(
        "--replay", action="store_true", help="Open the recording immediately."
    )
    args.add_argument("--check", choices=("personal", "shared", "policy"))
    options = args.parse_args()
    if options.replay:
        replay()
        return
    print(
        "Need to join immediately? Double-click Start here.html for the offline workshop.",
        flush=True,
    )
    env = os.environ.copy()
    env["UV_PROJECT_ENVIRONMENT"] = str(ROOT / ".venv")
    try:
        uv = installer()
        sync = [
            uv,
            "sync",
            "--locked",
            "--no-dev",
            "--inexact",
            "--no-build",
            "--python",
            "3.12",
        ]
        local_node = not system_node_ready()
        if local_node:
            sync.extend(["--extra", "local-node"])
        print("Checking local files. First-time setup may need a download.", flush=True)
        cached = subprocess.run(
            sync + ["--offline"], cwd=ROOT, env=env, capture_output=True, check=False
        )
        if cached.returncode:
            subprocess.run(sync, cwd=ROOT, env=env, check=True)
        if local_node:
            location = subprocess.check_output(
                [
                    str(PYTHON),
                    "-c",
                    "import nodejs_wheel; print(nodejs_wheel.__path__[0])",
                ],
                cwd=ROOT,
                env=env,
                text=True,
            ).strip()
            node_dir = Path(location) if WINDOWS else Path(location) / "bin"
            env["PATH"] = str(node_dir) + os.pathsep + env.get("PATH", "")
        command = [str(PYTHON), str(ROOT / "run.py")]
        if options.check:
            return subprocess.call(
                command + ["--check", options.check], cwd=ROOT, env=env
            )
        subprocess.run(command + ["--preflight-runtime"], cwd=ROOT, env=env, check=True)
    except (
        OSError,
        RuntimeError,
        subprocess.SubprocessError,
        zipfile.BadZipFile,
    ) as error:
        print("Live setup could not finish:", error, file=sys.stderr)
        if not (options.prepare or options.check):
            replay()
        return 1
    if options.prepare:
        print("Ready. Use the same start command on workshop day.")
        return 0
    return subprocess.call(command + ["--open"], cwd=ROOT, env=env)


if __name__ == "__main__":
    sys.exit(main())
