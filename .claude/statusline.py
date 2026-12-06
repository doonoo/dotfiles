#!/usr/bin/env python3
"""Claude Code status line · powerline style · Catppuccin Mocha (purple/blue).

  ( ✦ Opus 5.5 )( ~/Projects/foo )( main ±3 )( ━━━━━━━━ 38% )

Reads the session JSON Claude Code sends on stdin. Icons are written as
codepoints because Nerd Font glyphs get lost when typed into files.
"""
import json, os, subprocess, sys

try:
    data = json.load(sys.stdin)
except Exception:
    data = {}

# ── Catppuccin Mocha ────────────────────────────────────
MAUVE, BLUE, LAVENDER, SAPPHIRE = "cba6f7", "89b4fa", "b4befe", "74c7ec"
SURFACE0, SURFACE1, CRUST, TEXT = "313244", "45475a", "11111b", "cdd6f4"
PEACH, RED = "fab387", "f38ba8"

# Colors chosen with /themes (knight-rice mod) override the defaults
try:
    _t = json.load(open(os.path.expanduser("~/.cache/claude-rice/theme.json")))
    _h = lambda k, d: (_t.get(k) or d).lstrip("#")
    MAUVE, BLUE, LAVENDER = _h("accent", MAUVE), _h("accent2", BLUE), _h("accent3", LAVENDER)
    SURFACE0, CRUST, TEXT, SAPPHIRE = _h("surface", SURFACE0), _h("crust", CRUST), _h("text", TEXT), _h("accent3", SAPPHIRE)
    SURFACE1 = _h("muted", SURFACE1)
except Exception:
    pass

def fg(h): return f"\033[38;2;{int(h[0:2],16)};{int(h[2:4],16)};{int(h[4:6],16)}m"
def bg(h): return f"\033[48;2;{int(h[0:2],16)};{int(h[2:4],16)};{int(h[4:6],16)}m"
RESET, BOLD = "\033[0m", "\033[1m"

CAP_L, SEP = chr(0xE0B6), chr(0xE0B4)          # rounded powerline caps
I_FOLDER, I_BRANCH, I_HOME = chr(0xF07B), chr(0xE0A0), chr(0xF015)
I_DOT = chr(0xF013)                             # gear: dotfiles repo

segments = []                                   # (background, foreground, text)

# Model
model = (data.get("model") or {}).get("display_name") or "Claude"
segments.append((MAUVE, CRUST, f"{BOLD}✦ {model}"))

# Folder (last two parts, ~ for home)
cwd = (data.get("workspace") or {}).get("current_dir") or data.get("cwd") or os.getcwd()
home = os.path.expanduser("~")
if cwd == home:
    folder = f"{I_HOME} ~"
else:
    short = "~" + cwd[len(home):] if cwd.startswith(home + "/") else cwd
    parts = short.split("/")
    folder = f"{I_FOLDER} " + ("…/" + "/".join(parts[-2:]) if len(parts) > 3 else short)
segments.append((BLUE, CRUST, folder))

# Git: the folder's repo, or the dotfiles repo when in ~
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

# Context window: mini bar, turns peach then red as it fills
pct = (data.get("context_window") or {}).get("used_percentage")
if isinstance(pct, (int, float)):
    filled = max(0, min(8, round(pct / 12.5)))
    color = SAPPHIRE if pct < 60 else PEACH if pct < 85 else RED
    bar = fg(color) + "━" * filled + fg(SURFACE1) + "━" * (8 - filled)
    segments.append((SURFACE0, TEXT, f"{bar} {fg(color)}{pct:.0f}%"))

# ── Draw ────────────────────────────────────────────────
out = fg(segments[0][0]) + CAP_L
for i, (b, f, text) in enumerate(segments):
    out += bg(b) + fg(f) + f" {text} " + RESET
    nxt = segments[i + 1][0] if i + 1 < len(segments) else None
    out += (bg(nxt) if nxt else "") + fg(b) + SEP + RESET
print(out)
