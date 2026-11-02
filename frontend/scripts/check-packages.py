# Static check for packages/*.yaml: YAML parses, ids are unique, and every
# helper/script/timer a package references is defined by some package.
# It is not a substitute for Home Assistant "Check configuration".
# Needs PyYAML: `python -m pip install pyyaml` (or set PYTHONPATH to a folder with it).
import collections
import pathlib
import re
import sys

import yaml


class Loader(yaml.SafeLoader):
    pass


for tag in ("!secret", "!include", "!input", "!env_var"):
    Loader.add_constructor(tag, lambda loader, node: f"<{node.tag}>")

OWNED = ("input_boolean", "input_number", "input_select", "input_datetime", "input_text", "timer", "script")
SERVICES = {
    "turn_on", "turn_off", "toggle", "set_value", "select_option", "set_datetime", "start", "cancel",
    "pause", "finish", "reload", "increment", "decrement", "reset", "change", "select_next", "select_previous",
    "finished",  # timer.finished is an event type, not an entity
}
# Defined in the HAOS UI, not in packages; callers guard for them being unavailable.
EXTERNAL = {"script.ac_turn_on", "script.ac_turn_off"}


def check(root: pathlib.Path) -> list[str]:
    defined: set[str] = set()
    uids: collections.Counter[str] = collections.Counter()
    auto_ids: collections.Counter[str] = collections.Counter()
    texts: dict[str, str] = {}
    issues: list[str] = []

    for path in sorted(root.glob("*.yaml")):
        text = path.read_text(encoding="utf-8")
        texts[path.name] = text
        try:
            data = yaml.load(text, Loader=Loader) or {}
        except yaml.YAMLError as exc:
            issues.append(f"{path.name}: YAML parse error: {exc}")
            continue
        for domain in OWNED:
            defined.update(f"{domain}.{key}" for key in (data.get(domain) or {}))
        for block in data.get("template") or []:
            for kind in ("sensor", "binary_sensor"):
                for item in block.get(kind) or []:
                    if item.get("unique_id"):
                        uids[item["unique_id"]] += 1
                    if item.get("default_entity_id"):
                        defined.add(item["default_entity_id"])
        for auto in data.get("automation") or []:
            if auto.get("id"):
                auto_ids[auto["id"]] += 1

    issues += [f"duplicate template unique_id: {k}" for k, n in uids.items() if n > 1]
    issues += [f"duplicate automation id: {k}" for k, n in auto_ids.items() if n > 1]

    ref = re.compile(r"\b(" + "|".join(OWNED) + r")\.([a-z0-9_]+)\b")
    missing: dict[str, set[str]] = collections.defaultdict(set)
    for name, text in texts.items():
        for domain, obj in ref.findall(text):
            eid = f"{domain}.{obj}"
            if obj not in SERVICES and eid not in defined and eid not in EXTERNAL:
                missing[eid].add(name)
    issues += [f"referenced but not defined: {eid} ({', '.join(sorted(files))})" for eid, files in sorted(missing.items())]
    return issues


if __name__ == "__main__":
    packages = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "../packages")
    found = check(packages)
    for line in found:
        print("ISSUE", line)
    print(f"[check-packages] {len(list(packages.glob('*.yaml')))} packages, {len(found)} issues")
    sys.exit(1 if found else 0)
