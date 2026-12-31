"""Package web/ in Actions, or stage the published version on the mirror."""

import gzip
import hashlib
import io
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import time
from urllib.request import urlopen
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED


PAGES = "https://xuehaiwang.github.io/Liaochengyizhong3D/"
MAX_BYTES = 128 * 1024 * 1024


def validate(meta):
    if not (re.fullmatch("[0-9a-f]{40}", meta["commit"])
            and re.fullmatch("[0-9a-f]{64}", meta["sha256"])
            and type(meta["run"]) is int and meta["run"] > 0):
        raise ValueError("Invalid release metadata")


def check_path(name):
    if (not name or "\\" in name or name in ("version.json", "httpd.conf")
            or name.startswith("cgi-bin/") or name.endswith(".gz")
            or any(not part or part.startswith(".") or part == "httpd.conf"
                   for part in name.split("/"))):
        raise ValueError("Unexpected website path: " + name)


def pack(output, commit, run):
    output.mkdir()
    bundle = output / ("campus-" + commit + ".zip")
    for path in sorted(Path("web").rglob("*")):
        if path.is_symlink():
            raise ValueError("Symlinks are not published")
        if path.is_dir():
            continue
        name = path.relative_to("web").as_posix()
        check_path(name)
        dest = output / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, dest)

    # Only the Actions runner needs Node. The existing mirror receives ordinary files.
    subprocess.run(["node", Path(__file__).with_name("brotli.mjs"), output], check=True)
    files = sorted(p for p in output.rglob("*") if p.is_file())
    if sum(p.stat().st_size for p in files) > MAX_BYTES:
        raise ValueError("Check the mirror storage limit before publishing")
    with ZipFile(bundle, "x", ZIP_DEFLATED) as archive:
        for path in files:
            name = path.relative_to(output).as_posix()
            check_path(name)
            # Keep identical content byte-for-byte reproducible on workflow retries.
            archive.writestr(ZipInfo(name), path.read_bytes(), compress_type=ZIP_DEFLATED)
    meta = dict(commit=commit, run=int(run), sha256=hashlib.sha256(bundle.read_bytes()).hexdigest())
    validate(meta)
    (output / "version.json").write_text(json.dumps(meta) + "\n", encoding="utf-8")


def download(name, limit):
    # A fresh query each minute avoids a cached manifest after a new push.
    with urlopen(PAGES + name + "?t=" + str(int(time.time()) // 60), timeout=25) as response:
        if not response.geturl().startswith(PAGES):
            raise ValueError("Unexpected publication origin")
        data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError("Download exceeds mirror limit")
    return data


def stage(current, target):
    manifest = download("version.json", 4096)
    meta = json.loads(manifest)
    validate(meta)
    if current.exists():
        previous = json.loads(current.read_bytes())
        if meta["run"] <= previous["run"]:
            return
        if meta["sha256"] == previous["sha256"]:
            # The existing package already passed validation and the HTTP check.
            (target.parent / "version-only.json").write_bytes(manifest)
            print("Reusing unchanged campus files for", meta["commit"], flush=True)
            return
    bundle = download("campus-" + meta["commit"] + ".zip", MAX_BYTES)
    if hashlib.sha256(bundle).hexdigest() != meta["sha256"]:
        raise ValueError("Release checksum mismatch")
    target.mkdir()
    with ZipFile(io.BytesIO(bundle)) as archive:
        total = 0
        for entry in archive.infolist():
            check_path(entry.filename)
            total += entry.file_size
            if total > MAX_BYTES:
                raise ValueError("Uncompressed release exceeds mirror limit")
            path = target / entry.filename
            path.parent.mkdir(parents=True, exist_ok=True)
            # Write only ordinary files, without applying archive modes or links.
            with path.open("xb") as dest:
                dest.write(archive.read(entry))
            if entry.file_size > 1024:
                with path.open("rb") as src, gzip.open(str(path) + ".gz", "xb", 6) as dest:
                    shutil.copyfileobj(src, dest)
    if not (target / "index.html").stat().st_size:
        raise ValueError("Missing site entry point")
    (target / "version.json").write_bytes(manifest)
    print("Staged", meta["commit"], flush=True)


if __name__ == "__main__":
    if sys.argv[1:] == ["fetch"]:
        stage(Path("/srv/lcyz-campus/current/version.json"), Path("/run/lcyz-sync/site"))
    elif len(sys.argv) == 5 and sys.argv[1] == "pack":
        pack(Path(sys.argv[2]), sys.argv[3], sys.argv[4])
    else:
        raise SystemExit("usage: campus.py pack OUTPUT COMMIT RUN | fetch")
