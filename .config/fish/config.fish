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

    # ── Dotfiles (bare repo in ~/.dotfiles) ────────────
    alias dot 'git --git-dir=$HOME/.dotfiles --work-tree=$HOME'

    # ── Temps: CPU (k10temp) + GPU (amdgpu) ────────────
    function temps --description 'Show CPU/GPU temperatures'
        set -l cpu (sensors k10temp-pci-00c3 2>/dev/null | string match -r 'Tctl:\s+\+?([\d.]+)' )[2]
        set -l gpu (sensors 'amdgpu-*' 2>/dev/null | string match -r 'edge:\s+\+?([\d.]+)' )[2]
        printf '\uf2db  CPU  %s°C\n\U000f08ae  GPU  %s°C\n' $cpu $gpu
    end

    # ── Prompt ──────────────────────────────────────────
    if command -q starship
        starship init fish | source
    end
end
