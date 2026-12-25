# sidebar

A sidebar for Claude Code in the terminal, with recent chats, live activity and the files Claude changed:

- **Recent chats:** every saved chat on this computer, newest first, with its title and age. Click one (or Tab to it and press Enter) to open it. A chat from this folder opens right here; one from another folder, or while Claude is working, opens in a new kitty window. `●` marks chats that are open somewhere already.
- **Live activity:** Claude's thinking and writing as it happens, every tool call with its command or file, how long it took, the first lines of its result, and errors. Work done by subagents is indented. The top shows the model, how full the context is and an estimated cost.
- **Changes:** each file Claude edited in this chat, with lines added and removed. Click one to see exactly what changed. Files changed by a shell command are not listed.

Type `/sidebar` to open it, even while Claude is working. To open it with `ctrl+alt+s`, bind that to `command:sidebar` in `~/.claude/keybindings.json`. Closing it keeps it closed until you type that again. It opens by itself when the window is wide enough to dock it.

Keys while the sidebar has the keyboard (`ctrl+x tab`, or click it): `1` both, `2` chats, `3` activity, `4` changes, `a` all chats, `r` refresh, `d` more or less detail, `v` Claude Code's own verbose mode, `Esc` back to the prompt.

Colors follow the theme picked with knight-rice's `/themes`. Needs `python3`; opening chats in a new window needs `kitty` and `fish`. Everything stays on this computer.
