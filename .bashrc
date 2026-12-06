#
# ~/.bashrc
#

# If not running interactively, don't do anything
[[ $- != *i* ]] && return

# ── PATH ────────────────────────────────────────────────
export PATH="$HOME/.local/bin:$PATH"

# ── Aliases ─────────────────────────────────────────────
alias ls='ls --color=auto --group-directories-first'
alias ll='ls -lh'
alias la='ls -lAh'
alias grep='grep --color=auto'
alias ..='cd ..'

# ── History ─────────────────────────────────────────────
HISTSIZE=10000
HISTFILESIZE=20000
HISTCONTROL=ignoreboth:erasedups
shopt -s histappend

# ── Prompt ──────────────────────────────────────────────
# Shows: user@host  folder  (git branch)  ❯   — arrow turns red if last command failed
__git_branch() {
  local b
  b=$(git branch --show-current 2>/dev/null) && [[ -n $b ]] && printf ' \001\e[32m\002⎇ %s' "$b"
}
__prompt() {
  local status=$?
  local arrow='\[\e[35m\]❯'
  (( status != 0 )) && arrow='\[\e[31m\]❯'
  PS1="\[\e[36m\]\u@\h \[\e[34m\]\w\$(__git_branch)\n${arrow}\[\e[0m\] "
}
PROMPT_COMMAND=__prompt
