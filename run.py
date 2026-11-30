"""Run the workshop, check a build, or prepare presenter backups."""

import argparse
import sys


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--solution", action="store_true", help="Rehearse with completed code."
    )
    parser.add_argument(
        "--check", choices=("personal", "shared", "policy"), help="Check the saved code."
    )
    parser.add_argument(
        "--export", action="store_true", help="Build the offline replay and download."
    )
    parser.add_argument(
        "--evaluate",
        action="store_true",
        help="Audit the declared two groups of eight flies.",
    )
    parser.add_argument(
        "--verify",
        action="store_true",
        help="Check dense versus lazy neural integration.",
    )
    parser.add_argument(
        "--preflight",
        action="store_true",
        help="Check this laptop before starting the workshop.",
    )
    parser.add_argument(
        "--open", action="store_true", help="Open the workshop in a browser."
    )
    parser.add_argument(
        "--preflight-runtime", action="store_true", help=argparse.SUPPRESS
    )
    args = parser.parse_args()
    if args.preflight or args.preflight_runtime:
        try:
            from _internal.maze.preflight import check_laptop

            print(check_laptop(check_port=not args.preflight_runtime))
        except (ImportError, OSError, RuntimeError, ValueError) as error:
            print(f"Setup check failed: {error}", file=sys.stderr)
            raise SystemExit(1) from error
        return
    if args.check:
        from _internal.maze.checks import check

        try:
            print(check(args.check, args.solution))
        except Exception as error:
            print(f"{type(error).__name__}: {error}", file=sys.stderr)
            raise SystemExit(1) from error
        return
    if args.verify:
        import subprocess

        subprocess.run(["node", "_internal/brain/validate.ts"], check=True)
        return
    if args.evaluate:
        import json
        from pathlib import Path

        from _internal.maze.cohort_evaluate import evaluate

        result = evaluate([50000, 50008])
        Path("_maintainer/evaluation.json").write_text(json.dumps(result, indent=2))
        raise SystemExit(0 if result["passed"] else 1)
    if args.export:
        from _internal.maze.package import export

        export()
        return
    import uvicorn

    from _internal.maze import server

    server.reference_mode = args.solution
    if args.open:
        import socket
        import webbrowser

        with socket.socket() as listener:
            try:
                listener.bind(("127.0.0.1", 8766))
            except OSError:
                listener.bind(("127.0.0.1", 0))
            listener.listen()
            url = f"http://127.0.0.1:{listener.getsockname()[1]}"
            print(f"Open {url}. Keep this terminal open.", flush=True)
            webbrowser.open(url)
            uvicorn.Server(uvicorn.Config(server.app, log_level="warning")).run(
                sockets=[listener]
            )
        return
    print("Open http://127.0.0.1:8766")
    print(
        "Completed code"
        if args.solution
        else "Edit memory.py, then pipeline.py. Save and click Run again."
    )
    uvicorn.run(server.app, host="127.0.0.1", port=8766, log_level="warning")


if __name__ == "__main__":
    main()
