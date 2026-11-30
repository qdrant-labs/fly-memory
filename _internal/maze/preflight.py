"""Exercise the installed workshop dependencies before opening the server."""

import platform
import shutil
import socket
import subprocess

from . import memory
from .checks import check_eligibility
from .kernel import Kernel


def check_laptop(check_port=True):
    node = shutil.which("node")
    if node is None:
        raise RuntimeError("Install Node.js 22.18 or later and reopen your terminal.")
    version = subprocess.check_output([node, "--version"], text=True).strip()
    if tuple(map(int, version.lstrip("v").split(".")[:2])) < (22, 18):
        raise RuntimeError(f"Found Node.js {version}. Install Node.js 22.18 or later.")
    if check_port:
        with socket.socket() as listener:
            try:
                listener.bind(("127.0.0.1", 8766))
            except OSError as error:
                raise RuntimeError(
                    "Port 8766 is busy. Stop the running server and retry."
                ) from error
    # Test the installation independently of the two intentionally incomplete builds.
    check_eligibility(memory, "personal")
    with Kernel() as kernel:
        frame = kernel.step("preflight", 305, 30, 30)
        if frame["time_ms"] < 19.9:
            raise RuntimeError("The neural worker did not complete its first frame.")
    return (
        f"Ready on {platform.system()} {platform.machine()}. "
        f"Python {platform.python_version()}, Node.js {version}. "
        "Local vector search and neural computation passed."
    )
