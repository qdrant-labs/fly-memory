"""Supervise the local neural worker. Fail clearly when it stops or times out."""

import json
import shutil
import subprocess
from pathlib import Path
from queue import Empty, Queue
from threading import Thread


class Kernel:
    def __init__(self):
        node = shutil.which("node")
        if node is None:
            raise RuntimeError("Install Node.js 22.18 or later.")
        self.process = subprocess.Popen(
            [node, str(Path(__file__).with_name("neural.ts"))],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            bufsize=1,
        )
        self.responses = Queue()
        self.reader = Thread(target=self._read_responses, daemon=True)
        self.reader.start()
        try:
            self.info = self.request({"command": "info"})
        except Exception:
            self.close()
            raise

    def _read_responses(self):
        # Windows selectors support sockets but cannot monitor a subprocess pipe.
        try:
            for line in self.process.stdout:
                self.responses.put(line)
        finally:
            self.responses.put(None)

    def request(self, message):
        if self.process.poll() is not None:
            raise RuntimeError("The neural worker stopped. Restart the workshop.")
        self.process.stdin.write(json.dumps(message) + "\n")
        self.process.stdin.flush()
        try:
            line = self.responses.get(timeout=30)
        except Empty as error:
            self.close()
            raise RuntimeError(
                "The neural worker exceeded its 30-second deadline."
            ) from error
        if not line:
            detail = self.process.stderr.read()[-600:]
            raise RuntimeError(f"The neural worker stopped: {detail}")
        response = json.loads(line)
        if "error" in response:
            raise ValueError(response["error"])
        return response["result"]

    def step(self, fly, seed, left, right, trace=False):
        return self.request(
            {
                "command": "step",
                "fly": fly,
                "seed": seed,
                "left": left,
                "right": right,
                "ms": 20,
                "trace": trace,
            }
        )

    def drop(self, fly):
        return self.request({"command": "drop", "fly": fly})

    def close(self):
        if self.process.poll() is None:
            self.process.terminate()
        try:
            self.process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            self.process.kill()
            self.process.wait()
        self.reader.join()
        for stream in (self.process.stdin, self.process.stdout, self.process.stderr):
            stream.close()

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()
