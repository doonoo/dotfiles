#!/usr/bin/env bash
# Step 7: Neovim and its helpers (the config itself is in ~/.config/nvim)
#   neovim, tree-sitter-cli          -> the editor + building its syntax colors
#   lazygit                          -> git screen inside Neovim (Space g g)
#   *-language-server, pyright, ...  -> errors, go to definition, rename
#   ruff, stylua, shfmt, prettier    -> tidy up formatting (Space c f)
set -euo pipefail
pacman -S --needed --noconfirm \
    neovim tree-sitter-cli lazygit \
    pyright ruff lua-language-server stylua \
    bash-language-server shellcheck shfmt \
    typescript-language-server prettier marksman \
    vscode-html-languageserver vscode-css-languageserver vscode-json-languageserver
echo "Done. Open a new terminal and type: nvim"
