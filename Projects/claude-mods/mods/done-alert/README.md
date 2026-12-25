# done-alert

Plays a sound and shows a pop-up when Claude finishes, and a sound when it needs you (Claude Code shows its own pop-up for that). Nothing happens while you are looking at that Claude window.

`/alerts` shows the setting. `/alerts on`, `/alerts quiet` (no sound), `/alerts off` and `/alerts test` change or try it.

Made for Hyprland. Needs `hyprctl`, `jq`, `notify-send`, `pw-play` and the freedesktop sound theme. Without Hyprland it alerts every time.
