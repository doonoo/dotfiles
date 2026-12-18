"""Perk shop for Rapid Recall: coins, one-run perks and colour themes.

Perks only change the game (time, points, combo). They never touch Anki's
scheduling: a wrong answer is still recorded as wrong.
"""

from __future__ import annotations

import datetime
import html
import json
import os

from aqt import mw

ADDON_DIR = os.path.dirname(__file__)
STORE = os.path.join(ADDON_DIR, "user_files", "arcade.json")
STARTER_COINS = 100

PERKS = {
    "extra_time": ("⏱️", "Extra Time", "+60 seconds on the sprint", 50),
    "shield": ("\U0001f6e1️", "Combo Shield", "Your first wrong answer doesn't reset the combo", 40),
    "double": ("\U0001f4a5", "Double Points", "Points ×2 for the first minute", 60),
    "head_start": ("\U0001f680", "Head Start", "Begin the sprint at a ×5 combo", 45),
    "freeze": ("❄️", "Time Freeze", "Press Shift+F once to pause the clock for 15 s", 35),
    "speed": ("\U0001f3ce️", "Speed Demon", "Speed bonus window grows from 4 s to 6 s", 30),
}

# name: (gradient start, gradient end, accent, confetti colours, price)
THEMES = {
    "mocha": ("#89b4fa", "#cba6f7", "#cba6f7", ["#cba6f7", "#89b4fa", "#b4befe", "#a6e3a1", "#f9e2af", "#fab387", "#94e2d5"], 0),
    "ocean": ("#74c7ec", "#94e2d5", "#89dceb", ["#74c7ec", "#89dceb", "#94e2d5", "#89b4fa", "#b4befe"], 150),
    "aurora": ("#a6e3a1", "#cba6f7", "#94e2d5", ["#a6e3a1", "#94e2d5", "#cba6f7", "#b4befe", "#89dceb"], 150),
    "ember": ("#fab387", "#f9e2af", "#fab387", ["#fab387", "#f9e2af", "#eba0ac", "#f5e0dc", "#cba6f7"], 150),
    "galaxy": ("#8839ef", "#1e66f5", "#b4befe", ["#8839ef", "#1e66f5", "#b4befe", "#cba6f7", "#f5e0dc", "#89dceb"], 300),
}
THEME_LABEL = {"mocha": "Mocha", "ocean": "Ocean", "aurora": "Aurora", "ember": "Ember", "galaxy": "Galaxy"}

COIN = "\U0001fa99"


# ------------------------------------------------------------------ storage


def load() -> dict:
    try:
        with open(STORE, encoding="utf-8") as f:
            d = json.load(f)
    except Exception:
        d = {}
    d.setdefault("best", 0)
    d.setdefault("best_combo", 0)
    d.setdefault("sprints", 0)
    d.setdefault("history", [])
    if "coins" not in d:
        d["coins"] = STARTER_COINS  # a welcome gift so the shop can be tried right away
    d.setdefault("armed", [])
    d.setdefault("themes", ["mocha"])
    d.setdefault("theme", "mocha")
    d.setdefault("coin_log", [])
    return d


def save(d: dict) -> None:
    os.makedirs(os.path.dirname(STORE), exist_ok=True)
    tmp = STORE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f, indent=1)
    os.replace(tmp, STORE)


def add_coins(n: int, why: str) -> int:
    if n <= 0:
        return 0
    d = load()
    d["coins"] += n
    d["coin_log"] = (d["coin_log"] + [[datetime.datetime.now().isoformat(timespec="minutes"), n, why]])[-100:]
    save(d)
    return n


def take_armed() -> list[str]:
    """Hand the armed perks to a sprint that is starting, and clear them."""
    d = load()
    perks = [p for p in d["armed"] if p in PERKS]
    d["armed"] = []
    save(d)
    return perks


def theme() -> tuple:
    return THEMES.get(load().get("theme", "mocha"), THEMES["mocha"])


def theme_css() -> str:
    a, b, c, _conf, _p = theme()
    return f":root{{--ctp-a:{a};--ctp-b:{b};--ctp-c:{c};}}"


def confetti_colors() -> list[str]:
    return theme()[3]


# ------------------------------------------------------------------ actions


def buy(key: str) -> str:
    d = load()
    if key in PERKS:
        icon, name, _how, price = PERKS[key]
        if key in d["armed"]:
            return f"{name} is already ready for your next sprint."
        if d["coins"] < price:
            return f"Not enough coins for {name} (need {price})."
        d["coins"] -= price
        d["armed"].append(key)
        save(d)
        return f"{icon} {name} ready for your next sprint!"
    if key in THEMES:
        price = THEMES[key][4]
        if key in d["themes"]:
            d["theme"] = key
            save(d)
            return f"{THEME_LABEL[key]} theme on."
        if d["coins"] < price:
            return f"Not enough coins for the {THEME_LABEL[key]} theme (need {price})."
        d["coins"] -= price
        d["themes"].append(key)
        d["theme"] = key
        save(d)
        return f"{THEME_LABEL[key]} theme unlocked and on!"
    return ""


def refund(key: str) -> str:
    d = load()
    if key in d["armed"] and key in PERKS:
        d["armed"].remove(key)
        d["coins"] += PERKS[key][3]
        save(d)
        return f"{PERKS[key][1]} refunded."
    return ""


# ------------------------------------------------------------------ shop screen


def shop_html(message: str = "") -> str:
    d = load()
    coins = d["coins"]
    cards = []
    for key, (icon, name, how, price) in PERKS.items():
        armed = key in d["armed"]
        if armed:
            btn = f"<button class='own' onclick=\"pycmd('ctp:refund:{key}')\" title='Click to get your coins back'>Ready ✓</button>"
        else:
            dis = "" if coins >= price else " disabled"
            btn = f"<button class='buy'{dis} onclick=\"pycmd('ctp:buy:{key}')\">{COIN} {price}</button>"
        cards.append(
            f"<div class='perk{' armed' if armed else ''}'><div class='ic'>{icon}</div>"
            f"<div class='tx'><b>{html.escape(name)}</b><span>{html.escape(how)}</span></div>{btn}</div>"
        )
    themes = []
    for key, (a, b, _c, _conf, price) in THEMES.items():
        owned = key in d["themes"]
        on = d.get("theme") == key
        if on:
            btn = "<button class='own' disabled>On</button>"
        elif owned:
            btn = f"<button class='buy' onclick=\"pycmd('ctp:buy:{key}')\">Use</button>"
        else:
            dis = "" if coins >= price else " disabled"
            btn = f"<button class='buy'{dis} onclick=\"pycmd('ctp:buy:{key}')\">{COIN} {price}</button>"
        themes.append(
            f"<div class='theme{' on' if on else ''}'><div class='sw' style='background:linear-gradient(135deg,{a},{b})'></div>"
            f"<b>{THEME_LABEL[key]}</b>{btn}</div>"
        )
    msg = f"<div class='msg'>{html.escape(message)}</div>" if message else ""
    return f"""
<div class='box'>
  <div class='top'><h2>\U0001f6d2 Perk Shop</h2><div class='coins'>{COIN} {coins:,}</div>
    <button class='x' onclick="pycmd('ctp:shopclose')">✕</button></div>
  <div class='sub'>Perks last for one Rapid Recall sprint. Earn coins from sprints (1 per 10 points), personal bests, your daily goal and achievements.</div>
  {msg}
  <div class='perks'>{''.join(cards)}</div>
  <h3>Themes <span>· colours for the timer, XP bar and confetti · yours to keep</span></h3>
  <div class='themes'>{''.join(themes)}</div>
  <div class='foot'><button class='go' onclick="pycmd('ctp:shopclose');pycmd('ctp:rapid')">⚡ Start Rapid Recall</button></div>
</div>"""


def show_shop(web, message: str = "") -> None:
    web.eval(
        "(function(){var s=document.getElementById('ctp-shop');"
        "if(!s){s=document.createElement('div');s.id='ctp-shop';document.body.appendChild(s);"
        "s.addEventListener('click',function(e){if(e.target===s)pycmd('ctp:shopclose');});}"
        f"s.innerHTML={json.dumps(shop_html(message))};"
        "var b=s.querySelector('button.buy:not([disabled])')||s.querySelector('button.go');if(b)b.focus();})();"
    )
    web.setFocus()  # take keyboard focus from the bottom bar so Tab/Enter work in the shop


def close_shop(web) -> None:
    web.eval("(function(){var s=document.getElementById('ctp-shop');if(s)s.remove();})();")


SHOP_CSS = """
#ctp-shop { position: fixed; inset: 0; z-index: 10005; background: rgba(17,17,27,.8); backdrop-filter: blur(4px); display: grid; place-items: center; font-family: Inter, sans-serif; text-align: left; }
#ctp-shop .box { width: 640px; max-width: calc(100% - 32px); max-height: calc(100% - 40px); overflow: auto; background: #1e1e2e; border: 1px solid #45475a; border-radius: 20px; padding: 20px 24px; box-shadow: 0 20px 60px rgba(0,0,0,.5); color: #cdd6f4; }
#ctp-shop .top { display: flex; align-items: center; gap: 12px; }
#ctp-shop h2 { margin: 0; font-size: 22px; flex: 1; }
#ctp-shop .coins { font: 800 18px "JetBrainsMono Nerd Font", monospace; color: #f9e2af; background: #181825; border: 1px solid #45475a; padding: 4px 12px; border-radius: 99px; }
#ctp-shop .x { background: transparent !important; border: none !important; color: #7f849c !important; font-size: 18px; min-width: 0; margin: 0; cursor: pointer; }
#ctp-shop .sub { color: #7f849c; font-size: 12px; margin: 6px 0 12px; }
#ctp-shop .msg { background: rgba(203,166,247,.12); border: 1px solid rgba(203,166,247,.4); color: #cba6f7; padding: 8px 12px; border-radius: 10px; font-weight: 600; font-size: 13px; margin-bottom: 10px; }
#ctp-shop .perks { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
#ctp-shop .perk { display: flex; align-items: center; gap: 10px; background: #181825; border: 1px solid #313244; border-radius: 12px; padding: 10px 12px; }
#ctp-shop .perk.armed { border-color: var(--ctp-c, #cba6f7); box-shadow: inset 0 0 0 1px var(--ctp-c, #cba6f7); }
#ctp-shop .ic { font-size: 22px; width: 32px; text-align: center; }
#ctp-shop .tx { flex: 1; display: flex; flex-direction: column; }
#ctp-shop .tx b { font-size: 14px; } #ctp-shop .tx span { font-size: 11.5px; color: #7f849c; line-height: 1.3; }
#ctp-shop button { margin: 0; min-width: 64px; padding: 6px 10px !important; font-weight: 700; font-size: 12px; cursor: pointer; border-radius: 9px !important; }
#ctp-shop button.buy { background: #313244 !important; border: 1px solid #45475a !important; color: #f9e2af !important; }
#ctp-shop button.buy:hover:not([disabled]) { border-color: #f9e2af !important; }
#ctp-shop button[disabled] { opacity: .4; cursor: default; }
#ctp-shop button.own { background: rgba(166,227,161,.15) !important; border: 1px solid #a6e3a1 !important; color: #a6e3a1 !important; }
#ctp-shop h3 { font-size: 14px; margin: 16px 0 8px; } #ctp-shop h3 span { color: #7f849c; font-weight: 400; font-size: 12px; }
#ctp-shop .themes { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
#ctp-shop .theme { background: #181825; border: 1px solid #313244; border-radius: 12px; padding: 8px; display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 12px; }
#ctp-shop .theme.on { border-color: var(--ctp-c, #cba6f7); }
#ctp-shop .sw { width: 100%; height: 26px; border-radius: 8px; }
#ctp-shop .foot { text-align: center; margin-top: 16px; }
#ctp-shop button.go { background: linear-gradient(135deg, #8839ef, #1e66f5) !important; color: #fff !important; border: none !important; padding: 9px 24px !important; font-size: 14px; }
"""
