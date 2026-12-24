#!/usr/bin/env python3
"""Put the installer page and the files of one release together in a folder for GitHub Pages.

  python3 scripts/build.py --version 0.1 --release <folder with the release files> --output <folder>
"""

import argparse
import hashlib
import json
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Where each file goes in the reader's memory, in the order in which they are written.
BOOT = {"bootloader.bin": 0x0, "partitions.bin": 0x8000, "boot_app0.bin": 0xE000}
APP_OFFSET = 0x10000


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", required=True)
    parser.add_argument("--release", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()

    app = f"fern-{args.version}-eego-a4.bin"
    shutil.copytree(ROOT / "site", args.output, dirs_exist_ok=True)

    firmware = args.output / "firmware"
    firmware.mkdir(exist_ok=True)
    with zipfile.ZipFile(args.release / f"fern-{args.version}-eego-a4-boot.zip") as boot:
        for name in BOOT:
            (firmware / name).write_bytes(boot.read(name))
    for name in (app, "LICENSE"):
        shutil.copy(args.release / name, firmware / name)

    files = []
    for name, offset in {**BOOT, app: APP_OFFSET}.items():
        data = (firmware / name).read_bytes()
        files.append({
            "name": name,
            "offset": offset,
            "sha256": hashlib.sha256(data).hexdigest(),
            "md5": hashlib.md5(data).hexdigest(),
        })
    release = {"version": args.version, "app": app, "files": files}
    (args.output / "release.json").write_text(json.dumps(release, indent=2) + "\n")


if __name__ == "__main__":
    main()
