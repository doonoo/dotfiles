# guardian

Two helpers for anyone still learning the command line.

**Plain English.** When Claude asks permission, a side panel says what each step of the command does and how risky it is: `✓` only looks, `●` changes something, `▲` be careful. In a narrow window it shows as a box above the question. `/explain` does the same for Claude's last command, and `/explain <command>` for any command you type. The notes are built in, so it is instant and uses none of your plan.

**Safety guard.** It checks every shell command, in every permission mode:

- **Blocked:** deleting your home folder, system folders or whole folders like `~/.config`; erasing or writing over a disk; changing the permissions of the whole system; fork bombs.
- **Asks you first:** force-pushing, `git reset --hard`, `git clean -f`, running a script straight from the internet, deleting snapshots, changing disk partitions.

It only ever makes a decision stricter, and asks you if its own check breaks. It is a safety net against accidents, not a wall: a command hidden inside a script file or built from variables can get past it. Keep backups.
