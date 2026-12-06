#!/usr/bin/env python3
"""Claude Code status line: model · folder · git branch · context used."""
import json, os, subprocess, sys

try:
    data = json.load(sys.stdin)
except Exception:
    data = {}

RESET, DIM = "\033[0m", "\033[2m"
MAGENTA, BLUE, GREEN, YELLOW, RED = "\033[35m", "\033[34m", "\033[32m", "\033[33m", "\033[31m"

model = (data.get("model") or {}).get("display_name") or "Claude"
cwd = (data.get("workspace") or {}).get("current_dir") or data.get("cwd") or os.getcwd()
home = os.path.expanduser("~")
folder = "~" + cwd[len(home):] if cwd.startswith(home) else cwd

parts = [f"{MAGENTA}✦ {model}{RESET}", f"{BLUE}\uf07b {folder}{RESET}"]

try:
    branch = subprocess.run(
        ["git", "-C", cwd, "branch", "--show-current"],
        capture_output=True, text=True, timeout=1,
    ).stdout.strip()
    if branch:
        parts.append(f"{GREEN}\ue0a0 {branch}{RESET}")
except Exception:
    pass

ctx = data.get("context_window") or {}
pct = ctx.get("used_percentage")
if isinstance(pct, (int, float)):
    color = GREEN if pct < 50 else YELLOW if pct < 80 else RED
    parts.append(f"{color}◔ {pct:.0f}% context{RESET}")

print(f" {DIM}│{RESET} ".join(parts))
