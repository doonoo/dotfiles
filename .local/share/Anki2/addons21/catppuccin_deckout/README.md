# Anki setup

`catppuccin_deckout` (this folder) is a custom add-on: Catppuccin Mocha theme,
stats dashboard on the deck list, reviewer progress bar and answer glow.

Add-ons from AnkiWeb (install with Tools > Add-ons > Get Add-ons, paste the code):

| Code       | Add-on                          | Why |
|------------|---------------------------------|-----|
| 2055492159 | AnkiConnect                     | Lets scripts/Claude add cards (localhost:8765 only) |
| 385888438  | Edit Field During Review (Cloze)| Ctrl+Click a card's text to fix it mid-review |
| 1933645497 | Fill the blanks                 | Type answers into cloze gaps |
| 24411424   | Customize Keyboard Shortcuts    | Rebind Anki shortcuts |
| 1237336370 | Speed Streak                    | Per-card timers, streak orb, sound effects (Inline Side Pane) |
| 1255432496 | Memory Forest                   | Pixel forest that grows from your reviews (its heatmap turned off) |
| 1722658993 | Puppy Reinforcement             | A puppy and a cheer every ~12 cards |

Built in here (`arcade.py`): XP & levels from the review log, 15 achievements,
confetti, and **Rapid Recall** - a 5-minute sprint (Shift+R on the deck list or a
deck page) with points, combos, speed bonus and a personal best
(`user_files/arcade.json`).

Perk Shop (`shop.py`, Shift+S or the Shop button): coins come from sprints
(1 per 10 points, +25 for a personal best), the daily goal (+20 once a day) and
achievements (+30). One-run perks: Extra Time, Combo Shield, Double Points,
Head Start, Time Freeze (Shift+F during a sprint), Speed Demon. Colour themes
(Ocean, Aurora, Ember, Galaxy) are kept once bought. Perks never change Anki's
scheduling. You start with 100 coins.

Skipped on purpose: Anki Killstreaks (account server code), Cristal Memoria
(online service, Discord/iPhone links).
 FSRS Helper (759844606) pings a third-party research server
on every start and invites you to upload your collection; Anki has load balancing
and easy days built in now.

## Deck presets

Kept in Anki's collection (not in this folder), so they're written down here.
Set them in a deck's Options (gear icon). One preset per subject:

| Preset                          | New/day | Decks |
|---------------------------------|---------|-------|
| Network+ · Exam                 | 8       | CompTIA Network+ N10-009 |
| Network+ · Extra                | 3       | Network+ N10-009 COMPLETE, Network+ N10-009 review |
| Spanish · Sentences             | 5       | Spanish Sentence Mining |
| Spanish · Grammar               | 4       | Spanish Grammar |
| Spanish · Vocab                 | 3       | Español, Frequency Dictionary v2, Core 1000, Cheat Sheet |
| Spanish · Patterns              | 10      | Spanish Pattern Drills |
| Mechanics                       | 3       | Automotive Mechanic, Foundational Maintenance, Starter Systems, Tools Mastery |
| Chinese                         | 5       | Chinese Beginner (Simplified) |
| Chinese · Traditional (paused)  | 0       | Chinese Beginner (Traditional), paused until Simplified is going well |

The limit counts per top-level deck, so about 62 new cards a day for these decks.
All presets (except Default) share: learning steps 1m 10m, relearn 10m,
reviews/day 9999, bury new/review/interday siblings, leech = tag only,
desired retention 90% (Network+ 92%).

Edit Field During Review needs `{{edit:Field}}` in card templates; that was set up
on 2026-12-17 for content fields only (backup of the old templates in
~/Documents/anki-backups/).
