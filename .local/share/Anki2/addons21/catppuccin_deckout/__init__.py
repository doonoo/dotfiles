"""Catppuccin Deck-Out: a Catppuccin Mocha (purple/blue) makeover for Anki.

- Recolours every Qt widget and web page (deck list, reviewer, editor, stats, options).
- Adds a dashboard under the deck list: streak, today, retention, goal ring,
  review heatmap and a Spanish word of the day.
- Reviewer: top progress bar and a coloured glow when you answer.
"""

from __future__ import annotations

import datetime
import html
import json
import os

import aqt
import aqt.colors
from aqt import gui_hooks, mw
from aqt.qt import QFont, QWebEngineScript
from aqt.theme import Theme, theme_manager
from aqt.webview import AnkiWebPage
from anki.utils import strip_html

from . import palette as P

ADDON_DIR = os.path.dirname(__file__)
CFG: dict = mw.addonManager.getConfig(__name__) or {}

# ---------------------------------------------------------------- colours

for _key, _val in P.ANKI_DARK.items():
    _entry = getattr(aqt.colors, _key, None)
    if isinstance(_entry, dict):
        _entry["dark"] = _val


def _theme_css() -> str:
    with open(os.path.join(ADDON_DIR, "theme.css"), encoding="utf-8") as f:
        css = f.read()
    var_block = " ".join(
        f"{P.css_var_name(k)}: {v} !important;" for k, v in P.ANKI_DARK.items()
    )
    return css.replace("__VARS__", var_block)


from . import arcade  # noqa: E402

THEME_CSS = _theme_css() + arcade.ARCADE_CSS

_INJECT_JS = """
(function () {
  var css = %s;
  function add() {
    var s = document.getElementById('ctp-theme');
    var parent = document.head || document.documentElement;
    if (!parent) return false;
    if (!s) { s = document.createElement('style'); s.id = 'ctp-theme'; s.textContent = css; }
    parent.appendChild(s);
    return true;
  }
  if (!add()) {
    new MutationObserver(function (m, o) { if (add()) o.disconnect(); })
      .observe(document, { childList: true, subtree: true });
  }
  document.addEventListener('DOMContentLoaded', add);
})();
""" % json.dumps(THEME_CSS)


def _make_script() -> QWebEngineScript:
    s = QWebEngineScript()
    s.setName("ctp-theme")
    s.setSourceCode(_INJECT_JS)
    s.setInjectionPoint(QWebEngineScript.InjectionPoint.DocumentCreation)
    s.setWorldId(QWebEngineScript.ScriptWorldId.MainWorld)
    s.setRunsOnSubFrames(True)
    return s


_done_profiles: set[int] = set()


def _ensure_profile(profile) -> None:
    if profile is None or id(profile) in _done_profiles:
        return
    profile.scripts().insert(_make_script())
    _done_profiles.add(id(profile))


_orig_profile_for_page = AnkiWebPage._profileForPage


def _profile_for_page(self, kind):
    profile = _orig_profile_for_page(self, kind)
    _ensure_profile(profile)
    return profile


AnkiWebPage._profileForPage = _profile_for_page
_ensure_profile(aqt.webview._profile_with_api_access)
_ensure_profile(aqt.webview._profile_without_api_access)

_QSS = f"""
QToolTip {{ background: {P.MANTLE}; color: {P.TEXT}; border: 1px solid {P.MAUVE}; padding: 4px 6px; }}
"""

_orig_apply_style = theme_manager.apply_style


def _apply_style() -> None:
    _orig_apply_style()
    app = mw.app
    if theme_manager.night_mode and _QSS not in (app.styleSheet() or ""):
        app.setStyleSheet((app.styleSheet() or "") + _QSS)


theme_manager.apply_style = _apply_style


def _on_profile_open() -> None:
    if CFG.get("force_dark_mode", True) and mw.pm.theme() != Theme.DARK:
        mw.pm.set_theme(Theme.DARK)
    theme_manager._current_widget_style = None  # force a full restyle with our colours
    theme_manager.apply_style()
    font_name = CFG.get("ui_font")
    if font_name:
        f = QFont(mw.app.font())
        f.setFamily(font_name)
        mw.app.setFont(f)
    # pages drawn before we were loaded
    js = "(function(){var s=document.getElementById('ctp-theme');if(!s){s=document.createElement('style');s.id='ctp-theme';s.textContent=%s;document.head.appendChild(s);}})();" % json.dumps(THEME_CSS)
    for web in (mw.web, getattr(mw.toolbar, "web", None), getattr(mw, "bottomWeb", None)):
        if web is not None:
            web.eval(js)


gui_hooks.profile_did_open.append(_on_profile_open)

# ---------------------------------------------------------------- dashboard

DAY = 86400


def _day_counts(days: int) -> dict[int, tuple[int, int]]:
    """{days_ago: (reviews, ms)} for the last `days` Anki days (0 = today)."""
    cutoff = mw.col.sched.day_cutoff
    base = cutoff - DAY * days
    rows = mw.col.db.all(
        "select (id/1000 - ?)/86400, count(), sum(time) from revlog "
        "where id >= ? and ease > 0 group by 1",
        base,
        base * 1000,
    )
    return {days - 1 - int(d): (n, t or 0) for d, n, t in rows}


def _streak() -> int:
    hist = _day_counts(3650)
    start = 0 if 0 in hist else 1  # today not started yet doesn't break the streak
    n = 0
    while (start + n) in hist:
        n += 1
    return n


def _retention_30d() -> tuple[float | None, int]:
    since = (mw.col.sched.day_cutoff - DAY * 30) * 1000
    total, passed = mw.col.db.first(
        "select count(), sum(case when ease > 1 then 1 else 0 end) from revlog "
        "where id >= ? and type = 1 and ease > 0",
        since,
    )
    if not total:
        return None, 0
    return passed / total, total


def _due_now(deck_browser) -> int:
    try:
        tree = deck_browser._render_data.tree
        return sum(c.new_count + c.learn_count + c.review_count for c in tree.children)
    except Exception:
        return 0


def _ring(done: int, goal: int) -> str:
    r, w = 24, 6
    circ = 2 * 3.14159 * r
    frac = min(done / goal, 1) if goal else 0
    color = P.GREEN if frac >= 1 else P.MAUVE
    return (
        f'<svg width="60" height="60" viewBox="0 0 60 60">'
        f'<circle cx="30" cy="30" r="{r}" fill="none" stroke="{P.SURFACE0}" stroke-width="{w}"/>'
        f'<circle cx="30" cy="30" r="{r}" fill="none" stroke="{color}" stroke-width="{w}" '
        f'stroke-linecap="round" stroke-dasharray="{circ * frac:.1f} {circ:.1f}" '
        f'transform="rotate(-90 30 30)"/>'
        f'<text x="30" y="34" text-anchor="middle" fill="{P.TEXT}" '
        f'font-family="JetBrainsMono Nerd Font, monospace" font-size="12" font-weight="700">'
        f"{int(frac * 100)}%</text></svg>"
    )


def _heatmap(goal: int) -> str:
    weeks = int(CFG.get("heatmap_weeks", 26))
    today = datetime.date.today()
    sun_idx = (today.weekday() + 1) % 7  # Sunday = 0
    cells = (weeks - 1) * 7 + sun_idx + 1
    counts = _day_counts(cells)
    total = sum(v[0] for v in counts.values())
    active = len(counts)
    parts = []
    for ago in range(cells - 1, -1, -1):
        n = counts.get(ago, (0, 0))[0]
        if n == 0:
            lvl = ""
        elif n < goal * 0.25:
            lvl = "l1"
        elif n < goal * 0.5:
            lvl = "l2"
        elif n < goal:
            lvl = "l3"
        else:
            lvl = "l4"
        cls = (lvl + (" today" if ago == 0 else "")).strip()
        day = today - datetime.timedelta(days=ago)
        parts.append(f'<i class="{cls}" title="{day:%a %d %b}: {n} reviews"></i>')
    legend = "".join(
        f'<i style="background:{c}"></i>'
        for c in (P.SURFACE0, "#3d3a63", "#5b5596", "#8f7fcf", P.MAUVE)
    )
    return (
        '<div class="heat"><div class="head">'
        f"<span><b>{total:,}</b> reviews in the last {weeks} weeks</span>"
        f"<span>studied on <b>{active}</b> days</span></div>"
        f'<div class="grid">{"".join(parts)}</div>'
        f'<div class="legend">less {legend} more</div></div>'
    )


_wod_cache: dict = {}


def _word_of_the_day() -> str:
    if not CFG.get("show_word_of_the_day", True):
        return ""
    today = datetime.date.today()
    if _wod_cache.get("day") == today:
        return _wod_cache["html"]
    out = ""
    try:
        name = CFG.get("word_of_the_day_notetype", "")
        nids = mw.col.find_notes(f'"note:{name}"')
        if nids:
            note = mw.col.get_note(nids[today.toordinal() % len(nids)])
            f = {k: html.escape(strip_html(v)) for k, v in note.items()}
            out = (
                '<div class="wod"><div class="k" style="font-size:11px;text-transform:uppercase;'
                'letter-spacing:.08em;color:#7f849c;font-weight:600">Palabra del día</div>'
                f'<div><span class="w">{f.get("Word", "")}</span>'
                f'<span class="pos">{f.get("Part-of-Speech", "")} · #{f.get("Rank", "")}</span></div>'
                f'<div class="d">{f.get("Definition", "")}</div>'
            )
            if f.get("Spanish"):
                out += f'<div class="ex">{f["Spanish"]} <span>— {f.get("English", "")}</span></div>'
            out += "</div>"
    except Exception:
        out = ""
    _wod_cache.update(day=today, html=out)
    return out


def _tile(key: str, value: str, sub: str, color: str = P.TEXT) -> str:
    return (
        f'<div class="tile"><div class="k">{key}</div>'
        f'<div class="v" style="color:{color}">{value}</div><div class="s">{sub}</div></div>'
    )


def _dashboard(deck_browser) -> str:
    goal = int(CFG.get("daily_goal", 200))
    today = _day_counts(1).get(0, (0, 0))
    done, ms = today
    streak = _streak()
    ret, ret_n = _retention_30d()
    due = _due_now(deck_browser)
    ret_txt = f"{ret * 100:.1f}%" if ret is not None else "—"
    ret_col = P.OVERLAY1 if ret is None else P.GREEN if ret >= 0.85 else (P.PEACH if (ret or 0) >= 0.75 else P.RED)
    goal_tile = (
        '<div class="tile goal">' + _ring(done, goal) +
        f'<div><div class="k">Daily goal</div><div class="v">{done}<span style="font-size:14px;color:#6c7086"> / {goal}</span></div>'
        f'<div class="s">{"goal reached" if done >= goal else f"{goal - done} to go"}</div></div></div>'
    )
    tiles = (
        goal_tile
        + _tile("Streak", f"{streak}d", "days in a row", P.PEACH if streak else P.OVERLAY1)
        + _tile("Today", f"{ms / 60000:.0f}m", f"{done} cards studied", P.BLUE)
        + _tile("Retention", ret_txt, f"last 30 days · {ret_n:,}" if ret_n else "no reviews in 30d", ret_col)
        + _tile("Due now", f"{due:,}", "cards ready", P.MAUVE)
    )
    return f'<div id="ctp-dash"><div class="row">{tiles}</div>{_heatmap(goal)}{_word_of_the_day()}</div>'


def _on_deck_browser(deck_browser, content) -> None:
    if not CFG.get("show_dashboard", True):
        return
    try:
        top = arcade.dashboard_html() if CFG.get("arcade", True) else ""
        content.tree = top + _dashboard(deck_browser) + content.tree
    except Exception as e:  # never break the deck list
        print("catppuccin_deckout dashboard error:", e)


gui_hooks.deck_browser_will_render_content.append(_on_deck_browser)

# ---------------------------------------------------------------- reviewer

import time

_session = {"start_ms": int(time.time() * 1000)}
_EASE_COLORS = {1: P.RED, 2: P.PEACH, 3: P.GREEN, 4: P.BLUE}


def _on_state_change(new_state: str, old_state: str) -> None:
    if new_state == "review" and old_state != "review":
        _session["start_ms"] = int(time.time() * 1000)


def _on_show_question(card) -> None:
    if not CFG.get("progress_bar", True):
        return
    try:
        left = sum(mw.col.sched.counts())
    except Exception:
        return
    # counted from the review log, so undo is handled automatically
    done = mw.col.db.scalar(
        "select count() from revlog where id >= ? and ease > 0", _session["start_ms"]
    ) or 0
    total = max(done + left, 1)
    pct = done / total * 100
    mw.reviewer.web.eval(
        "(function(){var p=document.getElementById('ctp-progress');"
        "if(!p){p=document.createElement('div');p.id='ctp-progress';p.appendChild(document.createElement('div'));"
        "document.body.appendChild(p);var l=document.createElement('div');l.id='ctp-progress-label';document.body.appendChild(l);}"
        f"p.firstChild.style.width='{pct:.1f}%';"
        f"document.getElementById('ctp-progress-label').textContent='{done} / {total}';}})();"
    )


def _on_answer(reviewer, card, ease: int) -> None:
    if not CFG.get("answer_flash", True):
        return
    color = _EASE_COLORS.get(ease, P.MAUVE)
    reviewer.web.eval(
        "(function(){var f=document.getElementById('ctp-flash');"
        "if(!f){f=document.createElement('div');f.id='ctp-flash';document.body.appendChild(f);}"
        f"f.style.boxShadow='inset 0 0 70px 6px {color}66';"
        "f.classList.remove('go');void f.offsetWidth;f.classList.add('go');})();"
    )


gui_hooks.state_did_change.append(_on_state_change)
gui_hooks.reviewer_did_show_question.append(_on_show_question)
gui_hooks.reviewer_did_answer_card.append(_on_answer)

arcade.setup()
