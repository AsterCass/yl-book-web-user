"""Create one deployable archive from the AWS build. No credentials or AWS connection."""
from hashlib import sha256
from pathlib import Path
import os
import re
import tempfile
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
SITE = "user"
DIST = ROOT / "dist-aws"
SAFE = re.compile(r"(?:index\.html|favicon\.svg|(?:assets|img|animation|doc)/(?:[\w-]+/)*[\w-]+\.(?:js|css|woff2?|ttf|webp|jpg|png|md|json))", re.ASCII)


def build():
    if not DIST.is_dir() or DIST.resolve() != DIST:
        raise ValueError("Expected dist-aws")
    output = ROOT / (SITE + ".zip")
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
        path = Path(tmp) / output.name
        with ZipFile(path, "w") as archive:
            for src in sorted(DIST.rglob("*")):
                name = src.relative_to(DIST).as_posix()
                if src.is_symlink() or src.resolve() != src:
                    raise ValueError("Linked build path")
                if src.is_dir():
                    continue
                if not src.is_file() or not SAFE.fullmatch(name):
                    raise ValueError("Unexpected build file: " + name)
                archive.writestr(ZipInfo(name), src.read_bytes(), compress_type=ZIP_DEFLATED)
        with ZipFile(path) as archive:
            files = archive.infolist()
            if len(files) > 3000 or sum(i.file_size for i in files) >= 150 * 1024**2 or archive.testzip():
                raise ValueError("Archive size or CRC")
            if ("doc/terms-of-service.md" in archive.namelist()) != (SITE == "user"):
                raise ValueError("Wrong site")
            entry, = re.findall(rb'src="/(assets/[\w-]+\.js)"', archive.read("index.html"))
            js = archive.read(entry.decode("ascii"))
            if b"https://api.zbohtech.com" not in js or b"https://api.zyyboh.com" in js:
                raise ValueError("Unexpected API")
        digest = sha256(path.read_bytes()).hexdigest()
        os.replace(path, output)
    print("Upload:", output, "-> deploy/" + output.name)
    print("EC2 SSM: sudo /opt/yl/scripts/deploy", SITE, digest)


if __name__ == "__main__":
    build()
