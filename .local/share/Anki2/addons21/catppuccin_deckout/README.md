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

Skipped on purpose: FSRS Helper (759844606) pings a third-party research server
on every start and invites you to upload your collection; Anki has load balancing
and easy days built in now.

Edit Field During Review needs `{{edit:Field}}` in card templates; that was set up
on 2026-12-17 for content fields only (backup of the old templates in
~/Documents/anki-backups/).
