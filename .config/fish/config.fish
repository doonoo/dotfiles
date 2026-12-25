# ╭──────────────────────────────────────────╮
# │  fish · Catppuccin Mocha                 │
# ╰──────────────────────────────────────────╯
fish_add_path ~/.local/bin
set -gx SSH_AUTH_SOCK $XDG_RUNTIME_DIR/gcr/ssh   # GNOME Keyring SSH agent

if status is-interactive
    set -g fish_greeting ""
    fish_config theme choose catppuccin-mocha
    # purple/blue instead of the theme's pinks
    set -g fish_color_param b4befe
    set -g fish_color_redirection cba6f7
    set -g fish_color_operator cba6f7
    set -g fish_color_escape 74c7ec
    set -g fish_color_end cba6f7
    set -g fish_color_cwd 89b4fa
    set -g fish_color_user cba6f7
    set -g fish_pager_color_prefix cba6f7

    # Show system info when opening a new terminal (not inside Claude Code / Antigravity / VS Code)
    if not set -q CLAUDECODE; and not set -q ANTIGRAVITY_AGENT; and not set -q VSCODE_PID; and test "$TERM" = xterm-kitty
        fastfetch
    end

    # ── Modern replacements ─────────────────────
    alias ls  'eza --icons=auto --group-directories-first'
    alias ll  'eza -l --icons=auto --group-directories-first --git --time-style=relative'
    alias la  'eza -la --icons=auto --group-directories-first --git --time-style=relative'
    alias lt  'eza --tree --level=2 --icons=auto'
    alias cat 'bat --paging=never --style=plain'
    command -q duf;  and alias df 'duf'
    command -q dust; and alias du 'dust'
    abbr -a .. 'cd ..'
    abbr -a ... 'cd ../..'

    # ── Shortcuts ───────────────────────────────
    abbr -a cc   'claude'
    abbr -a ccr  'claude --resume'
    abbr -a ccc  'claude --continue'
    abbr -a ag   'agy'
    abbr -a agc  'agy -c'
    abbr -a agv  'agy agentview'
    abbr -a lg   'lazygit'
    alias keys   'keybinds --print'
    abbr -a up   'paru -Syu'
    abbr -a in   'paru -S'
    abbr -a un   'paru -Rns'
    abbr -a snaps 'snapper -c root list'
    abbr -a v    'nvim'
    abbr -a ytsync   'python3 ~/Documents/setup/yt-music-sync.py'
    abbr -a ytstatus 'python3 ~/Documents/setup/yt-music-sync.py --status'
    abbr -a ytupdate 'python3 ~/Documents/setup/yt-music-sync.py --refresh'
    abbr -a ytpick   'python3 ~/Documents/setup/yt-music-pick.py'
    command -q nvim; and set -gx EDITOR nvim   # programs that open an editor use Neovim

    # Dotfiles (bare repo in ~/.dotfiles)
    alias dot 'git --git-dir=$HOME/.dotfiles --work-tree=$HOME'

    # Temps: CPU (k10temp) + GPU (amdgpu)
    function temps --description 'Show CPU/GPU temperatures'
        set -l cpu (sensors k10temp-pci-00c3 2>/dev/null | string match -r 'Tctl:\s+\+?([\d.]+)')[2]
        set -l gpu (sensors 'amdgpu-*' 2>/dev/null | string match -r 'edge:\s+\+?([\d.]+)')[2]
        printf '  CPU  %s°C\n󰢮  GPU  %s°C\n' $cpu $gpu
    end

    # ── Tools ───────────────────────────────────
    # fzf: Ctrl+R history, Ctrl+T files, Alt+C dirs — Catppuccin colors
    set -gx FZF_DEFAULT_OPTS "--height 40% --layout=reverse --border=rounded \
--color=bg+:#313244,bg:#1e1e2e,spinner:#cba6f7,hl:#89b4fa \
--color=fg:#cdd6f4,header:#89b4fa,info:#cba6f7,pointer:#cba6f7 \
--color=marker:#b4befe,fg+:#cdd6f4,prompt:#cba6f7,hl+:#89b4fa \
--color=selected-bg:#45475a,border:#6c7086"
    set -gx FZF_CTRL_T_OPTS "--preview 'bat --color=always --style=numbers --line-range=:200 {} 2>/dev/null || eza --tree --level=2 --icons=auto --color=always {}'"
    set -gx FZF_ALT_C_OPTS  "--preview 'eza --tree --level=2 --icons=auto --color=always {}'"
    command -q fzf;      and fzf --fish | source
    command -q zoxide;   and zoxide init fish --cmd cd | source   # `cd` learns your favorite folders
    command -q starship; and starship init fish | source
end

# Ring the terminal bell when sudo asks for a password (kitty turns that into a notification)
set -gx SUDO_PROMPT (printf '\a')'[sudo] password for %p: '


# Added by Antigravity CLI installer
set -gx PATH "/home/emmanuel/.local/bin" $PATH
