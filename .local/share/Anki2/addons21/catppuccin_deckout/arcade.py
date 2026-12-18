"""Deck-Out Arcade: XP & levels, achievements, confetti and the Rapid Recall sprint.

XP and most achievements are worked out from Anki's own review log, so they are
the same on every computer and can't get out of step. Only Rapid Recall scores
are kept in user_files/arcade.json.
"""

from __future__ import annotations

import datetime
import html
import json
import math
import os
import time

from aqt import gui_hooks, mw
from aqt.qt import QTimer
from aqt.utils import tooltip

from . import palette as P
from . import shop

ADDON_DIR = os.path.dirname(__file__)
STORE = os.path.join(ADDON_DIR, "user_files", "arcade.json")
CFG: dict = mw.addonManager.getConfig(__name__.split(".")[0]) or {}
SPRINT_SECONDS = int(CFG.get("rapid_recall_seconds", 300))

XP_FOR_EASE = {1: 2, 2: 5, 3: 10, 4: 12}
RANKS = [
    (0, "Novato", P.OVERLAY2),
    (5, "Aprendiz", P.TEAL),
    (10, "Apprentice Tech", P.GREEN),
    (20, "Journeyman", P.SAPPHIRE),
    (30, "Specialist", P.BLUE),
    (40, "Expert", P.LAVENDER),
    (55, "Master", P.MAUVE),
    (75, "Grandmaster", P.PEACH),
    (100, "Legend", P.YELLOW),
]

# emoji written as escapes so they survive any editor
E = {
    "bolt": "⚡", "fire": "\U0001f525", "trophy": "\U0001f3c6", "star": "⭐",
    "seed": "\U0001f331", "hundred": "\U0001f4af", "run": "\U0001f3c3", "moon": "\U0001f319",
    "sun": "\U0001f305", "brain": "\U0001f9e0", "rocket": "\U0001f680", "crown": "\U0001f451",
    "target": "\U0001f3af", "medal": "\U0001f3c5", "gem": "\U0001f48e", "cal": "\U0001f4c5",
}

# ------------------------------------------------------------------ storage


def _load() -> dict:
    return shop.load()


def _save_unused(data: dict) -> None:
    os.makedirs(os.path.dirname(STORE), exist_ok=True)
    with open(STORE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=1)


_save = shop.save


# ------------------------------------------------------------------ XP & levels


def total_xp() -> int:
    return int(
        mw.col.db.scalar(
            "select sum(case ease when 1 then 2 when 2 then 5 when 3 then 10 "
            "when 4 then 12 else 0 end) from revlog where ease > 0"
        )
        or 0
    ) + int(_load().get("bonus_xp", 0))


def xp_for_level(level: int) -> int:
    return 60 * level * level


def level_info(xp: int) -> tuple[int, int, int]:
    """(level, xp into this level, xp this level needs)"""
    lvl = int(math.sqrt(xp / 60))
    lo, hi = xp_for_level(lvl), xp_for_level(lvl + 1)
    return lvl, xp - lo, hi - lo


def rank_for(level: int) -> tuple[str, str]:
    name, color = RANKS[0][1], RANKS[0][2]
    for lvl, n, c in RANKS:
        if level >= lvl:
            name, color = n, c
    return name, color


# ------------------------------------------------------------------ achievements


def _day_stats() -> tuple[int, int, int]:
    """(best day count, current streak, total reviews)"""
    cutoff = mw.col.sched.day_cutoff
    rows = mw.col.db.all(
        "select (? - id/1000) / 86400, count() from revlog where ease > 0 and id < ? group by 1",
        cutoff,
        cutoff * 1000,
    )
    days = {int(d): n for d, n in rows}
    best = max(days.values(), default=0)
    start = 0 if 0 in days else 1
    streak = 0
    while (start + streak) in days:
        streak += 1
    return best, streak, sum(days.values())


def _hours_seen() -> set[int]:
    rows = mw.col.db.list("select distinct cast(strftime('%H', id/1000, 'unixepoch', 'localtime') as int) from revlog where ease > 0")
    return set(rows)


def achievements() -> list[tuple[str, str, str, bool]]:
    """[(icon, name, how, earned)]"""
    best_day, streak, total = _day_stats()
    hours = _hours_seen()
    goal = int(CFG.get("daily_goal", 200))
    a = _load()
    return [
        (E["seed"], "First Steps", "Review your first card", total >= 1),
        (E["target"], "Goal Getter", f"Hit your daily goal ({goal})", best_day >= goal),
        (E["hundred"], "Century", "100 reviews in one day", best_day >= 100),
        (E["run"], "Marathon", "500 reviews in one day", best_day >= 500),
        (E["fire"], "On Fire", "3-day streak", streak >= 3),
        (E["cal"], "Week Warrior", "7-day streak", streak >= 7),
        (E["medal"], "Habit Formed", "30-day streak", streak >= 30),
        (E["crown"], "Unstoppable", "100-day streak", streak >= 100),
        (E["brain"], "Thousand Club", "1,000 total reviews", total >= 1000),
        (E["gem"], "Ten Thousand", "10,000 total reviews", total >= 10000),
        (E["bolt"], "Sprinter", "Finish a Rapid Recall", a.get("sprints", 0) >= 1),
        (E["rocket"], "Combo King", "25 combo in Rapid Recall", a.get("best_combo", 0) >= 25),
        (E["trophy"], "High Scorer", "1,500 points in one Rapid Recall", a.get("best", 0) >= 1500),
        (E["moon"], "Night Owl", "Study between midnight and 4am", bool(hours & {0, 1, 2, 3})),
        (E["sun"], "Early Bird", "Study between 5 and 7am", bool(hours & {5, 6})),
    ]


# ------------------------------------------------------------------ dashboard


def dashboard_html() -> str:
    xp = total_xp()
    lvl, into, need = level_info(xp)
    rank, rcol = rank_for(lvl)
    pct = into / need * 100 if need else 0
    a = _load()
    ach = achievements()
    earned = sum(1 for x in ach if x[3])
    deck = mw.col.decks.name(mw.col.decks.get_current_id()).split("::")[-1]
    badges = "".join(
        f'<span class="ach{" on" if got else ""}" title="{html.escape(name)}: {html.escape(how)}">{icon}</span>'
        for icon, name, how, got in ach
    )
    armed = [shop.PERKS[k] for k in a.get("armed", []) if k in shop.PERKS]
    armed_html = (
        "ready: " + " ".join(f'<span title="{html.escape(n)}">{i}</span>' for i, n, _h, _p in armed)
        if armed else "no perks ready"
    )
    return f"""<style>{shop.theme_css()}</style>
<div id="ctp-arcade">
  <div class="lvl">
    <div class="badge" style="border-color:{rcol};color:{rcol}">{lvl}</div>
    <div class="lvlinfo">
      <div class="rank"><b style="color:{rcol}">{html.escape(rank)}</b><span>{xp:,} XP</span></div>
      <div class="xpbar"><div style="width:{pct:.1f}%"></div></div>
      <div class="next">{need - into:,} XP to level {lvl + 1}</div>
    </div>
  </div>
  <div class="rr">
    <div class="rrtitle">{E["bolt"]} Rapid Recall</div>
    <div class="rrsub">{SPRINT_SECONDS // 60} min sprint · {html.escape(deck)} · Shift+R</div>
    <div class="rrmeta"><span class="rrbest">best {a.get("best", 0):,} pts</span><span class="rrcoins">{shop.COIN} {a.get("coins", 0):,}</span></div>
    <div class="rrperks">{armed_html}</div>
    <div class="rrbtns"><button class="go" onclick="pycmd('ctp:rapid')">Start</button><button class="sh" onclick="pycmd('ctp:shop')">\U0001f6d2 Shop · Shift+S</button></div>
  </div>
  <div class="achs"><div class="k">Achievements · {earned}/{len(ach)}</div><div class="row">{badges}</div></div>
</div>"""


ARCADE_CSS = """
#ctp-arcade { width: 860px; max-width: calc(100% - 32px); margin: 0 auto 14px; display: grid; grid-template-columns: 1.3fr 1fr; gap: 12px; font-family: Inter, sans-serif; text-align: left; }
#ctp-arcade .lvl, #ctp-arcade .achs { background: #181825; border: 1px solid #313244; border-radius: 14px; padding: 12px 16px; }
#ctp-arcade .lvl { display: flex; gap: 14px; align-items: center; }
#ctp-arcade .badge { width: 50px; height: 50px; border-radius: 50%; border: 3px solid; display: grid; place-items: center; font: 800 20px "JetBrainsMono Nerd Font", monospace; background: #11111b; flex: none; box-shadow: 0 0 18px rgba(203,166,247,.25); }
#ctp-arcade .lvlinfo { flex: 1; }
#ctp-arcade .rank { display: flex; justify-content: space-between; font-size: 14px; }
#ctp-arcade .rank span { color: #7f849c; font: 600 12px "JetBrainsMono Nerd Font", monospace; }
#ctp-arcade .xpbar { height: 8px; background: #313244; border-radius: 99px; margin: 7px 0 5px; overflow: hidden; }
#ctp-arcade .xpbar div { height: 100%; background: linear-gradient(90deg, var(--ctp-a, #89b4fa), var(--ctp-b, #cba6f7)); border-radius: 99px; box-shadow: 0 0 10px rgba(203,166,247,.6); }
#ctp-arcade .next { font-size: 11px; color: #7f849c; }
#ctp-arcade .rr { grid-row: span 2; display: flex; flex-direction: column; justify-content: center; border-radius: 14px; padding: 16px 18px; color: #fff; background: linear-gradient(135deg, #8839ef 0%, #5b5fc7 55%, #1e66f5 100%); box-shadow: 0 8px 26px rgba(136,57,239,.35); transition: transform 120ms, box-shadow 120ms; }
#ctp-arcade .rr:hover { transform: translateY(-2px); box-shadow: 0 12px 30px rgba(136,57,239,.5); }
#ctp-arcade .rrtitle { font-size: 24px; font-weight: 800; letter-spacing: -.01em; }
#ctp-arcade .rrsub { font-size: 13px; opacity: .85; margin-top: 2px; }
#ctp-arcade .rrmeta { display: flex; gap: 6px; margin-top: 10px; }
#ctp-arcade .rrcoins { font: 700 13px "JetBrainsMono Nerd Font", monospace; background: rgba(17,17,27,.35); padding: 3px 10px; border-radius: 99px; color: #f9e2af; }
#ctp-arcade .rrperks { font-size: 12px; opacity: .9; margin-top: 8px; } #ctp-arcade .rrperks span { font-size: 15px; }
#ctp-arcade .rrbtns { display: flex; gap: 8px; margin-top: 10px; }
#ctp-arcade .rrbtns button { margin: 0; flex: 1; padding: 7px 10px !important; font-weight: 700; cursor: pointer; border-radius: 10px !important; }
#ctp-arcade .rrbtns .go { background: #fff !important; color: #5b2bbf !important; border: none !important; }
#ctp-arcade .rrbtns .sh { background: rgba(17,17,27,.35) !important; color: #fff !important; border: 1px solid rgba(255,255,255,.35) !important; }
#ctp-arcade .rrbest { margin-top: 0; font: 700 13px "JetBrainsMono Nerd Font", monospace; background: rgba(17,17,27,.35); align-self: flex-start; padding: 3px 10px; border-radius: 99px; }
#ctp-arcade .achs .k { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: #7f849c; font-weight: 600; margin-bottom: 6px; }
#ctp-arcade .achs .row { display: flex; flex-wrap: wrap; gap: 5px; }
#ctp-arcade .ach { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 9px; background: #11111b; font-size: 16px; filter: grayscale(1); opacity: .28; cursor: default; }
#ctp-arcade .ach.on { filter: none; opacity: 1; background: #313244; box-shadow: inset 0 0 0 1px #45475a; }

/* reviewer HUD */
#ctp-hud { position: fixed; bottom: 14px; left: 50%; transform: translateX(-50%); z-index: 10000; display: flex; align-items: center; gap: 14px; padding: 7px 16px; border-radius: 99px; background: rgba(17,17,27,.92); border: 1px solid #45475a; font: 700 14px "JetBrainsMono Nerd Font", monospace; color: #cdd6f4; box-shadow: 0 6px 20px rgba(0,0,0,.4); }
#ctp-hud .t { color: #89b4fa; min-width: 48px; } #ctp-hud .t.low { color: #f38ba8; animation: ctppulse 1s infinite; }
#ctp-hud .s { color: #cba6f7; } #ctp-hud .c { color: #fab387; }
#ctp-hud .bar { position: absolute; left: 14px; right: 14px; bottom: 2px; height: 2px; border-radius: 2px; background: #313244; overflow: hidden; }
#ctp-hud .bar div { height: 100%; background: linear-gradient(90deg, var(--ctp-a, #89b4fa), var(--ctp-b, #cba6f7)); }
#ctp-hud .p { font-size: 13px; letter-spacing: 2px; } #ctp-hud .t.fz { color: #89dceb; }
@keyframes ctppulse { 50% { opacity: .45; } }
.ctp-pop { position: fixed; left: 50%; bottom: 70px; transform: translateX(-50%); z-index: 10001; pointer-events: none; font: 800 20px "JetBrainsMono Nerd Font", monospace; animation: ctppop 900ms ease-out forwards; text-shadow: 0 2px 10px rgba(0,0,0,.6); }
@keyframes ctppop { 0% { opacity: 0; transform: translate(-50%, 10px) scale(.8); } 20% { opacity: 1; transform: translate(-50%, 0) scale(1.1); } 100% { opacity: 0; transform: translate(-50%, -40px) scale(1); } }
.ctp-toast { position: fixed; top: 60px; left: 50%; transform: translateX(-50%); z-index: 10002; padding: 12px 22px; border-radius: 14px; background: #181825; border: 1px solid #cba6f7; color: #cdd6f4; font: 600 15px Inter, sans-serif; box-shadow: 0 10px 30px rgba(203,166,247,.35); animation: ctptoast 3.2s ease forwards; text-align: center; }
.ctp-toast b { color: #cba6f7; font-size: 18px; display: block; }
@keyframes ctptoast { 0% { opacity: 0; transform: translate(-50%, -14px); } 10%, 85% { opacity: 1; transform: translate(-50%, 0); } 100% { opacity: 0; transform: translate(-50%, -10px); } }
#ctp-results { position: fixed; inset: 0; z-index: 10003; background: rgba(17,17,27,.82); display: grid; place-items: center; font-family: Inter, sans-serif; backdrop-filter: blur(4px); }
#ctp-results .box { background: #1e1e2e; border: 1px solid #45475a; border-radius: 20px; padding: 26px 34px; min-width: 340px; text-align: center; box-shadow: 0 20px 60px rgba(0,0,0,.5); }
#ctp-results h2 { margin: 0 0 4px; font-size: 26px; color: #cdd6f4; }
#ctp-results .big { font: 800 46px "JetBrainsMono Nerd Font", monospace; background: linear-gradient(90deg, #89b4fa, #cba6f7); -webkit-background-clip: text; color: transparent; margin: 6px 0; }
#ctp-results .pb { color: #f9e2af; font-weight: 700; margin-bottom: 8px; }
#ctp-results .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 14px 0 18px; }
#ctp-results .grid div { background: #181825; border-radius: 12px; padding: 8px 4px; }
#ctp-results .grid b { display: block; font: 700 18px "JetBrainsMono Nerd Font", monospace; color: #cdd6f4; }
#ctp-results .grid span { font-size: 11px; color: #7f849c; text-transform: uppercase; letter-spacing: .06em; }
#ctp-results button { margin: 0 6px; padding: 9px 18px !important; border-radius: 10px !important; font-weight: 700; cursor: pointer; border: 1px solid #45475a !important; background: #313244 !important; color: #cdd6f4 !important; }
#ctp-results .coinsw { color: #f9e2af; font: 700 15px "JetBrainsMono Nerd Font", monospace; margin-top: -6px; margin-bottom: 4px; }
#ctp-results button.p { background: linear-gradient(180deg, #9d5cf5, #8839ef) !important; border: none !important; color: #fff !important; }
""" + shop.SHOP_CSS

CONFETTI_JS = """
window.ctpConfetti = function (n) {
  var c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:10004';
  c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  var x = c.getContext('2d'), cols = window.ctpCols || ['#cba6f7', '#89b4fa', '#b4befe', '#a6e3a1', '#f9e2af', '#fab387', '#94e2d5'], ps = [];
  for (var i = 0; i < (n || 160); i++) ps.push({x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight / 3,
    vx: (Math.random() - .5) * 16, vy: Math.random() * -14 - 4, s: 4 + Math.random() * 6, r: Math.random() * 6,
    vr: (Math.random() - .5) * .3, c: cols[i % cols.length]});
  var t0 = performance.now();
  (function f(t) {
    var k = (t - t0) / 2200; x.clearRect(0, 0, c.width, c.height);
    ps.forEach(function (p) { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      x.save(); x.globalAlpha = Math.max(0, 1 - k); x.translate(p.x, p.y); x.rotate(p.r);
      x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
    if (k < 1) requestAnimationFrame(f); else c.remove();
  })(t0);
};
"""

# ------------------------------------------------------------------ reviewer effects


def _js(code: str) -> None:
    if mw.state == "review" and mw.reviewer and mw.reviewer.web:
        mw.reviewer.web.eval("(function(){try{" + code + "}catch(e){}})();")


def _ensure_helpers() -> None:
    _js(
        "if(!window.ctpConfetti){" + CONFETTI_JS + "}"
        "if(!document.getElementById('ctp-arcade-css')){var s=document.createElement('style');"
        "s.id='ctp-arcade-css';s.textContent=" + json.dumps(ARCADE_CSS) + ";document.head.appendChild(s);}"
        "var v=document.getElementById('ctp-theme-vars');if(!v){v=document.createElement('style');v.id='ctp-theme-vars';document.head.appendChild(v);}"
        f"v.textContent={json.dumps(shop.theme_css())};window.ctpCols={json.dumps(shop.confetti_colors())};"
    )


def _pop(text: str, color: str) -> None:
    _js(
        "var d=document.createElement('div');d.className='ctp-pop';"
        f"d.style.color='{color}';d.textContent={json.dumps(text)};"
        "document.body.appendChild(d);setTimeout(function(){d.remove()},950);"
    )


def _toast(title: str, sub: str, confetti: bool = True) -> None:
    _js(
        "var d=document.createElement('div');d.className='ctp-toast';"
        f"d.innerHTML={json.dumps('<b>' + html.escape(title) + '</b>' + html.escape(sub))};"
        "document.body.appendChild(d);setTimeout(function(){d.remove()},3300);"
        + ("window.ctpConfetti&&ctpConfetti(140);" if confetti else "")
    )


# ------------------------------------------------------------------ session tracking (level ups, goal, achievements)

_state: dict = {"level": None, "earned": None, "goal_done": None}


def _snapshot() -> None:
    _state["level"] = level_info(total_xp())[0]
    _state["earned"] = {n for _, n, _, got in achievements() if got}
    _state["goal_done"] = _reviews_today() >= int(CFG.get("daily_goal", 200))


def _reviews_today() -> int:
    start = (mw.col.sched.day_cutoff - 86400) * 1000
    return mw.col.db.scalar("select count() from revlog where id >= ? and ease > 0", start) or 0


def _on_state_change(new: str, old: str) -> None:
    if new == "review" and old != "review":
        _snapshot()
    if old == "review" and new != "review" and _sprint["active"]:
        _end_sprint(show=False)


def _on_show_question(card) -> None:
    _ensure_helpers()
    if _sprint["active"]:
        _draw_hud()


_answers_since_check = {"n": 0}


def _on_answer(reviewer, card, ease: int) -> None:
    if not CFG.get("arcade", True):
        return
    xp = XP_FOR_EASE.get(ease, 0)
    if _sprint["active"]:
        _sprint_answer(card, ease)
    else:
        _pop(f"+{xp} XP", {1: P.RED, 2: P.PEACH, 3: P.GREEN, 4: P.BLUE}[ease])
    if _state["level"] is None:
        return
    lvl = level_info(total_xp())[0]
    if lvl > _state["level"]:
        rank, _ = rank_for(lvl)
        _toast(f"LEVEL UP! {lvl}", f"{rank} · keep going")
        _state["level"] = lvl
    goal = int(CFG.get("daily_goal", 200))
    if not _state["goal_done"] and _reviews_today() >= goal:
        _state["goal_done"] = True
        d = shop.load()
        today = datetime.date.today().isoformat()
        extra = ""
        if d.get("goal_coin_day") != today:
            d["goal_coin_day"] = today
            shop.save(d)
            shop.add_coins(20, "daily goal")
            extra = f" · +20 {shop.COIN}"
        _toast(f"{E['target']} Daily goal reached!", f"{goal} reviews today{extra}")
    # achievements are a little heavier to compute: check every 10 answers
    _answers_since_check["n"] += 1
    if _answers_since_check["n"] >= 10:
        _answers_since_check["n"] = 0
        _check_achievements()


def _check_achievements() -> None:
    if _state["earned"] is None:
        return
    now = {n: (i, how) for i, n, how, got in achievements() if got}
    for name in now.keys() - _state["earned"]:
        icon, how = now[name]
        shop.add_coins(30, f"achievement: {name}")
        _toast(f"{icon} Achievement: {name}", f"{how} · +30 {shop.COIN}")
    _state["earned"] = set(now)


# ------------------------------------------------------------------ Rapid Recall

_sprint: dict = {"active": False}
_timer = QTimer(mw)


def start_sprint() -> None:
    if mw.col is None:
        return
    if not any(mw.col.sched.counts()):
        tooltip(f"Nothing due in {mw.col.decks.name(mw.col.decks.get_current_id())} right now. Pick another deck.")
        return
    perks = set(shop.take_armed())
    total = SPRINT_SECONDS + (60 if "extra_time" in perks else 0)
    now = time.time()
    _sprint.clear()
    _sprint.update(active=True, start=now, end=now + total, total=total, answered=0, correct=0,
                   combo=5 if "head_start" in perks else 0, best_combo=0, score=0,
                   deck=mw.col.decks.name(mw.col.decks.get_current_id()),
                   perks=perks, shield=("shield" in perks), freeze=("freeze" in perks), frozen_until=0.0)
    _timer.start(500)
    mw.moveToState("review")
    if perks:
        names = ", ".join(shop.PERKS[p][1] for p in shop.PERKS if p in perks)
        QTimer.singleShot(600, lambda: _toast(f"{E['bolt']} Perks active", names, confetti=False))


def _sprint_answer(card, ease: int) -> None:
    s = _sprint
    secs = card.time_taken(capped=False) / 1000
    s["answered"] += 1
    if ease > 1:
        s["correct"] += 1
        s["combo"] += 1
        s["best_combo"] = max(s["best_combo"], s["combo"])
    elif s.get("shield") and s["combo"] > 0:
        s["shield"] = False
        _toast("\U0001f6e1\ufe0f Combo Shield!", f"your x{s['combo']} combo is safe", confetti=False)
    else:
        s["combo"] = 0
    base = {1: 0, 2: 6, 3: 10, 4: 12}[ease]
    mult = 1 + 0.1 * min(s["combo"], 30)
    fast, ok = (6, 10) if "speed" in s.get("perks", ()) else (4, 8)
    speed = 10 if secs < fast else 5 if secs < ok else 0
    pts = int(base * mult + (speed if ease > 1 else 0))
    if "double" in s.get("perks", ()) and time.time() - s["start"] < 60:
        pts *= 2
    s["score"] += pts
    label = f"+{pts}"
    if s["combo"] >= 5:
        label += f"  x{s['combo']}"
    if speed and ease > 1:
        label += f"  {E['bolt']}"
    _pop(label, P.MAUVE if ease > 1 else P.RED)
    if s["combo"] in (10, 25, 50, 100):
        _toast(f"{E['fire']} {s['combo']} COMBO!", "you're on fire", confetti=s["combo"] >= 25)


def _draw_hud() -> None:
    s = _sprint
    left = max(0, s["end"] - time.time())
    _js(
        "var h=document.getElementById('ctp-hud');"
        "if(!h){h=document.createElement('div');h.id='ctp-hud';"
        "h.innerHTML='<span class=t></span><span class=s></span><span class=c></span><span class=p></span><div class=bar><div></div></div>';"
        "document.body.appendChild(h);}"
        f"window.ctpEnd=Date.now()+{int(left * 1000)};window.ctpTotal={int(s['total'] * 1000)};"
        f"window.ctpFrozen=Date.now()+{int(max(0, s.get('frozen_until', 0) - time.time()) * 1000)};"
        f"h.querySelector('.p').textContent={json.dumps(_hud_perks())};"
        f"h.querySelector('.s').textContent={json.dumps(f'{s['score']:,} pts')};"
        f"h.querySelector('.c').textContent={json.dumps(f'x{s['combo']} combo' if s['combo'] else '')};"
        "if(!window.ctpTick){window.ctpTick=setInterval(function(){var h=document.getElementById('ctp-hud');if(!h)return;"
        "var now=Date.now(),fz=now<window.ctpFrozen,l=Math.max(0,window.ctpEnd-Math.max(now,window.ctpFrozen)),m=Math.floor(l/60000),sec=Math.floor(l%60000/1000);"
        "var t=h.querySelector('.t');t.textContent=(fz?'\\u2744 ':'')+m+':'+(sec<10?'0':'')+sec;t.className='t'+(fz?' fz':(l<30000?' low':''));"
        "h.querySelector('.bar div').style.width=(l/window.ctpTotal*100)+'%';},200);}"
    )


def _hud_perks() -> str:
    s = _sprint
    out = []
    if s.get("shield"):
        out.append(shop.PERKS["shield"][0])
    if s.get("freeze"):
        out.append(shop.PERKS["freeze"][0])
    if "double" in s.get("perks", ()) and time.time() - s.get("start", 0) < 60:
        out.append("x2")
    return " ".join(out)


def use_freeze() -> None:
    s = _sprint
    if not s.get("active") or mw.state != "review":
        return
    if not s.get("freeze"):
        tooltip("No Time Freeze for this sprint. Buy one in the Perk Shop.")
        return
    s["freeze"] = False
    s["end"] += 15
    s["frozen_until"] = time.time() + 15
    _draw_hud()
    _toast("\u2744\ufe0f Time Freeze!", "clock paused for 15 seconds", confetti=False)


def _tick() -> None:
    if not _sprint.get("active"):
        _timer.stop()
        return
    if mw.state == "review":
        _draw_hud()
    if time.time() >= _sprint["end"]:
        _end_sprint(show=True)


_timer.timeout.connect(_tick)


def _end_sprint(show: bool) -> None:
    s = dict(_sprint)
    _sprint["active"] = False
    _timer.stop()
    _js("var h=document.getElementById('ctp-hud');if(h)h.remove();")
    if not s.get("answered"):
        return
    data = _load()
    pb = s["score"] > data.get("best", 0)
    data["best"] = max(data.get("best", 0), s["score"])
    data["best_combo"] = max(data.get("best_combo", 0), s["best_combo"])
    data["sprints"] = data.get("sprints", 0) + 1
    data.setdefault("history", []).append({
        "date": datetime.datetime.now().isoformat(timespec="minutes"), "deck": s["deck"],
        "score": s["score"], "cards": s["answered"], "correct": s["correct"], "combo": s["best_combo"]})
    data["history"] = data["history"][-200:]
    _save(data)
    coins = shop.add_coins(s["score"] // 10 + (25 if pb else 0), "rapid recall")
    if not show:
        tooltip(f"Rapid Recall ended: {s['score']:,} pts · +{coins} coins" + (" · new best!" if pb else ""))
        return
    acc = round(s["correct"] / s["answered"] * 100)
    box = (
        f"<div class=box><h2>{E['bolt']} Time's up!</h2>"
        f"<div class=big>{s['score']:,}</div><div class=coinsw>+{coins} {shop.COIN}</div>"
        + (f"<div class=pb>{E['trophy']} New personal best!</div>" if pb else f"<div style='color:#7f849c'>best {data['best']:,}</div>")
        + f"<div class=grid><div><b>{s['answered']}</b><span>cards</span></div>"
        f"<div><b>{acc}%</b><span>correct</span></div><div><b>x{s['best_combo']}</b><span>best combo</span></div>"
        f"<div><b>{s['answered'] / (s['total'] / 60):.1f}</b><span>per min</span></div></div>"
        "<button class=p onclick=\"pycmd('ctp:rapid')\">Go again</button>"
        "<button onclick=\"pycmd('ctp:shop')\">\U0001f6d2 Shop</button>"
        "<button onclick=\"document.getElementById('ctp-results').remove()\">Keep studying</button>"
        "<button onclick=\"pycmd('ctp:decks')\">Decks</button></div>"
    )
    _js(
        "var r=document.getElementById('ctp-results');if(r)r.remove();"
        "r=document.createElement('div');r.id='ctp-results';"
        f"r.innerHTML={json.dumps(box)};document.body.appendChild(r);"
        "window.ctpConfetti&&ctpConfetti(220);"
    )


def _on_js_message(handled, message, context):
    if message == "ctp:rapid":
        _js("var r=document.getElementById('ctp-results');if(r)r.remove();")
        start_sprint()
        return True, None
    if message == "ctp:decks":
        mw.moveToState("deckBrowser")
        return True, None
    if message.startswith("ctp:"):
        web = mw.reviewer.web if mw.state == "review" else mw.web
        if message == "ctp:shop":
            if mw.state == "review":
                _ensure_helpers()
            shop.show_shop(web)
        elif message.startswith("ctp:buy:"):
            shop.show_shop(web, shop.buy(message.split(":", 2)[2]))
            if mw.state == "review":
                _ensure_helpers()  # new theme colours apply straight away
        elif message.startswith("ctp:refund:"):
            shop.show_shop(web, shop.refund(message.split(":", 2)[2]))
        elif message == "ctp:shopclose":
            shop.close_shop(web)
            if mw.state == "deckBrowser":
                mw.deckBrowser.refresh()
            elif mw.state == "overview":
                mw.overview.refresh()
        else:
            return handled
        return True, None
    return handled


# ------------------------------------------------------------------ overview (deck page) button


def _on_overview(overview, content) -> None:
    content.table += (
        f"<div style='margin-top:18px'><button id='ctp-rr-btn' onclick=\"pycmd('ctp:rapid')\" "
        "style='background:linear-gradient(135deg,#8839ef,#1e66f5)!important;color:#fff!important;border:none!important;"
        "padding:9px 26px!important;font-weight:700;box-shadow:0 6px 18px rgba(136,57,239,.35)'>"
        f"{E['bolt']} Rapid Recall · {SPRINT_SECONDS // 60} min</button>"
        f"<button onclick=\"pycmd('ctp:shop')\" style='margin-left:8px'>\U0001f6d2 Shop · {shop.COIN} {shop.load()['coins']:,}</button></div>"
    )


def _shortcut_pressed() -> None:
    if mw.state in ("deckBrowser", "overview"):
        start_sprint()


def setup() -> None:
    if not CFG.get("arcade", True):
        return
    from aqt.qt import QKeySequence, QShortcut

    sc = QShortcut(QKeySequence("Shift+R"), mw)
    sc.activated.connect(_shortcut_pressed)
    mw._ctp_rapid_shortcut = sc
    fz = QShortcut(QKeySequence("Shift+F"), mw)
    fz.activated.connect(use_freeze)
    mw._ctp_freeze_shortcut = fz
    sh = QShortcut(QKeySequence("Shift+S"), mw)
    sh.activated.connect(lambda: shop.show_shop(mw.web) if mw.state in ("deckBrowser", "overview") else None)
    mw._ctp_shop_shortcut = sh
    gui_hooks.state_did_change.append(_on_state_change)
    gui_hooks.reviewer_did_show_question.append(_on_show_question)
    gui_hooks.reviewer_did_answer_card.append(_on_answer)
    gui_hooks.webview_did_receive_js_message.append(_on_js_message)
    gui_hooks.overview_will_render_content.append(_on_overview)
