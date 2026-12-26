#!/usr/bin/env bash
# done-alert for Antigravity (agy + App): sound + pop-up when it finishes, unless you're looking at that window.
# Mode file: ~/.config/agy-hooks/done-alert.mode (on | quiet | off) — change it with `agy-alerts`.
in=$(cat)
printf '{"decision":"stop"}\n'
mode=$(cat "$HOME/.config/agy-hooks/done-alert.mode" 2>/dev/null || echo on)
[ "$mode" = off ] && [ -z "$ALERT_FORCE" ] && exit 0
j() { jq -r "$1 // empty" <<<"$in" 2>/dev/null; }
conv=$(j .conversationId); root=$(j .rootConversationId)
[ -n "$root" ] && [ -n "$conv" ] && [ "$root" != "$conv" ] && exit 0   # a helper agent finished, not your chat
[ "$(j .fullyIdle)" = false ] && exit 0                                 # still working in the background
case "$(j .terminationReason)" in
  NO_TOOL_CALL|INJECTED_RESPONSE) title="Antigravity is done";      sound=complete ;;
  TERMINAL_STEP_TYPE)             title="Antigravity needs you";     sound=window-question ;;
  ERROR|MAX_*)                    title="Antigravity stopped";       sound=dialog-error ;;
  *) exit 0 ;;                    # you cancelled it
esac
if [ -z "$ALERT_FORCE" ]; then
  front=$(hyprctl activewindow -j 2>/dev/null)
  fpid=$(jq -r '.pid // empty' <<<"$front"); fclass=$(jq -r '.class // empty' <<<"$front")
  case "$fclass" in agy|antigravity-app) exit 0 ;; esac
  p=$$
  while [ -n "$fpid" ] && [ "$p" -gt 1 ] 2>/dev/null; do
    [ "$p" = "$fpid" ] && exit 0
    p=$(awk '/^PPid:/ {print $2}' "/proc/$p/status" 2>/dev/null)
  done
fi
cwd=$(j .cwd); folder=$(basename "${cwd:-$HOME}")
asked=$(j .lastUserInput | tr '\n' ' ' | cut -c1-90)
sound_opt=()
[ "$mode" = quiet ] || sound_opt=(--sound "/usr/share/sounds/freedesktop/stereo/$sound.oga")
"$HOME/.local/bin/notify-focus" --class 'agy|antigravity-app' --title "$folder" "${sound_opt[@]}" -- -a Antigravity -i antigravity-app "$title" "${asked:+$asked
}in $folder" >/dev/null 2>&1
exit 0
