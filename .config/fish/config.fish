# ── PATH ────────────────────────────────────────────────
fish_add_path ~/.local/bin

if status is-interactive
    set -g fish_greeting ""          # no welcome message

    # ── Aliases ─────────────────────────────────────────
    alias ls 'ls --color=auto --group-directories-first'
    alias ll 'ls -lh'
    alias la 'ls -lAh'
    abbr -a .. 'cd ..'
    abbr -a cc 'claude'
    abbr -a ccr 'claude --resume'    # pick a past Claude Code chat
    abbr -a ccc 'claude --continue'  # jump back into the last one

    # ── Prompt ──────────────────────────────────────────
    if command -q starship
        starship init fish | source
    end
end
