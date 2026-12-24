#!/usr/bin/env bash
# Used by the C key in yazi: pack the given files into one archive here.
set -uo pipefail
stop() { read -rsn1 -p "$1  (press any key)"; exit 1; }
(( $# )) || stop "Nothing selected."
clear
printf '\n  Compressing %d item(s):\n' "$#"
printf '    %s\n' "${@##*/}" | head -15
base=${1##*/}; (( $# > 1 )) && base=${PWD##*/}
printf '\n  End the name with .zip, .7z or .tar.gz. Empty the line to cancel.\n\n'
read -rei "${base:-archive}.zip" -p '  Name: ' name || exit 0
[[ -n $name ]] || exit 0
[[ -e $name ]] && stop "  \"$name\" already exists, nothing was changed."
case $name in
    *.zip|*.7z) 7z a -- "$name" "$@" || stop "  Something went wrong." ;;
    *.tar.gz|*.tar.xz|*.tar.zst)
        args=(); for f in "$@"; do args+=(-C "$(dirname -- "$f")" "./$(basename -- "$f")"); done
        tar -caf "$name" "${args[@]}" || stop "  Something went wrong." ;;
    *) stop "  Use .zip, .7z or .tar.gz at the end." ;;
esac
