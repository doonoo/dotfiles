#!/usr/bin/env python3
"""Antigravity CLI (agy) status line · powerline style · Catppuccin Mocha (purple/blue).

  ( G Gemini Neon · high )( ~/Projects/foo )( main ±3 )( ━━━━━━━━ 42% )

Reads the session JSON Antigravity CLI pipes on stdin. Icons use chr(0x....)
so Nerd Font glyphs are never corrupted when editing files.
"""
import json, os, subprocess, sys

try:
    data = json.load(sys.stdin)
except Exception:
    data = {}

# Catppuccin Mocha (purple / blue, no pink)
MAUVE, BLUE, LAVENDER, SAPPHIRE = "cba6f7", "89b4fa", "b4befe", "74c7ec"
SURFACE0, SURFACE1, CRUST, TEXT = "313244", "45475a", "11111b", "cdd6f4"
PEACH, RED, GREEN = "fab387", "f38ba8", "a6e3a1"

def fg(h): return f"\033[38;2;{int(h[0:2],16)};{int(h[2:4],16)};{int(h[4:6],16)}m"
def bg(h): return f"\033[48;2;{int(h[0:2],16)};{int(h[2:4],16)};{int(h[4:6],16)}m"
RESET, BOLD = "\033[0m", "\033[1m"

CAP_L, SEP = chr(0xE0B6), chr(0xE0B4)
I_AGY = chr(0xF02AD)        # nf-md-google
I_FOLDER, I_BRANCH, I_HOME = chr(0xF07B), chr(0xE0A0), chr(0xF015)
I_DOT = chr(0xF013)

segments = []

# Model + effort
m = data.get("model") or {}
mname = m.get("display_name") or "Antigravity"
effort = m.get("effort")
mlabel = f"{I_AGY} {mname}" + (f" · {effort}" if effort else "")
segments.append((BLUE, CRUST, f"{BOLD}{mlabel}"))

# Cycle mode badge (only when non-default)
mode = data.get("cycle_mode")
if mode:
    mcol = MAUVE if mode == "plan" else GREEN if mode == "accept-edits" else PEACH
    segments.append((mcol, CRUST, f"{BOLD}{mode}"))

# Folder
cwd = (data.get("workspace") or {}).get("current_dir") or data.get("cwd") or os.getcwd()
home = os.path.expanduser("~")
if cwd == home:
    folder = f"{I_HOME} ~"
else:
    short = "~" + cwd[len(home):] if cwd.startswith(home + "/") else cwd
    parts = short.split("/")
    folder = f"{I_FOLDER} " + ("…/" + "/".join(parts[-2:]) if len(parts) > 3 else short)
segments.append((MAUVE, CRUST, folder))

# Git branch (or dotfiles when in ~)
def git(*args, git_dir=None):
    cmd = ["git"] + (["--git-dir", git_dir, "--work-tree", home] if git_dir else ["-C", cwd]) + list(args)
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=1)
        return r.stdout.strip() if r.returncode == 0 else None
    except Exception:
        return None

branch = git("branch", "--show-current")
if branch:
    changed = git("status", "--porcelain")
    n = len(changed.splitlines()) if changed else 0
    segments.append((LAVENDER, CRUST, f"{I_BRANCH} {branch}" + (f" ±{n}" if n else "")))
elif cwd == home and os.path.isdir(f"{home}/.dotfiles"):
    changed = git("status", "--porcelain", "-uno", git_dir=f"{home}/.dotfiles")
    n = len(changed.splitlines()) if changed else 0
    segments.append((LAVENDER, CRUST, f"{I_DOT} dotfiles" + (f" ±{n}" if n else " ✓")))

# Context window bar
pct = (data.get("context_window") or {}).get("used_percentage")
if isinstance(pct, (int, float)):
    filled = max(0, min(8, round(pct / 12.5)))
    color = SAPPHIRE if pct < 60 else PEACH if pct < 85 else RED
    bar = fg(color) + "━" * filled + fg(SURFACE1) + "━" * (8 - filled)
    segments.append((SURFACE0, TEXT, f"{bar} {fg(color)}{pct:.0f}%"))

out = fg(segments[0][0]) + CAP_L
for i, (b, f, text) in enumerate(segments):
    out += bg(b) + fg(f) + f" {text} " + RESET
    nxt = segments[i + 1][0] if i + 1 < len(segments) else None
    out += (bg(nxt) if nxt else "") + fg(b) + SEP + RESET
print(out)
