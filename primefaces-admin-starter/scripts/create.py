"""Create an independent Maven application in a new directory."""
import argparse
from pathlib import Path
import re
import shutil

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("directory", type=Path)
parser.add_argument("group")
parser.add_argument("artifact")
parser.add_argument("name")
args = parser.parse_args()
if not re.fullmatch(r"[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+", args.group):
    parser.error("Use a lowercase Java group such as org.example")
if not re.fullmatch(r"[a-z][a-z0-9]*(-[a-z0-9]+)*", args.artifact):
    parser.error("Use an artifact such as service-desk")
if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9 ._-]*", args.name):
    parser.error("Use letters, numbers, spaces, dots, underscores or hyphens")
root = Path(__file__).resolve().parents[1]
dest = args.directory.resolve()
if dest.is_relative_to(root):
    parser.error("Choose a new directory outside the starter")
dest.mkdir(parents=True, exist_ok=False)
for notice in ("LICENSE", "THIRD-PARTY-NOTICES.md"):
    shutil.copy2(root.parent / notice, dest / notice)
package = args.group + ".admin"
for entry in ["src", ".mvn", "mvnw", "mvnw.cmd", "pom.xml", ".gitignore",
              "README.md", "SECURITY.md", "ARCHITECTURE.md", "docs", "scripts/smoke.cjs", "scripts/locales.cjs", "scripts/date-time.cjs", "scripts/preferences.cjs"]:
    source = root / entry
    for path in source.rglob("*") if source.is_dir() else [source]:
        if not path.is_file():
            continue
        relative = path.relative_to(root).as_posix().replace("java/io/github/mullet/admin/", "java/" + package.replace(".", "/") + "/")
        target = dest / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, target)
        if target.suffix in {".java", ".xml", ".xhtml", ".properties", ".md"}:
            text = target.read_text()
            if entry == "README.md":
                text = text[:text.index("## Start a separate application")] + text[text.index("## Browser checks"):]
            if entry == "README.md":
                start = text.index("Both applications use the same")
                end = text.index("```", text.index("```sh", start) + 5) + 3
                text = text[:start] + ("Resolve the primefaces-admin-core snapshot from your local Maven repository "
                                       "or your organization's artifact repository.") + text[end:]
            # Keep core imports, the tag namespace and dependency coordinates stable.
            for area in ("portal", "security", "examples"):
                text = text.replace("io.github.mullet.admin." + area, package + "." + area)
            if entry == "README.md":
                text = text.replace("../LICENSE", "LICENSE").replace("../THIRD-PARTY-NOTICES.md", "THIRD-PARTY-NOTICES.md")
            if entry == "pom.xml":
                text = text.replace("${project.basedir}/..", "${project.basedir}")
                text = text.replace("<groupId>io.github.mullet</groupId>", f"<groupId>{args.group}</groupId>", 1)
            if entry == "README.md":
                text = text.replace("# PrimeFaces Admin", "# " + args.name, 1)
            if target.name in {"pom.xml", "application.properties"}:
                text = text.replace("PrimeFaces Admin", args.name).replace("<artifactId>primefaces-admin-starter</artifactId>", f"<artifactId>{args.artifact}</artifactId>")
            target.write_text(text)
print(dest)
