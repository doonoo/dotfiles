-- Neovim setup. Start here; every file is short on purpose, so read them!
--   lua/config/options.lua    how the editor behaves
--   lua/config/keymaps.lua    your shortcuts (leader = Space)
--   lua/config/autocmds.lua   small things that happen automatically
--   lua/config/tips.lua       the tips on the start screen
--   lua/plugins/ui.lua        theme, status bar, start screen, key hints
--   lua/plugins/editor.lua    finding files, git, yazi, surround, habits
--   lua/plugins/code.lua      colors, completion, errors, formatting
--   LEARN.md                  the practice plan (Space h l)
vim.g.mapleader = " "
vim.g.maplocalleader = "\\"

require("config.options")
require("config.keymaps")
require("config.autocmds")

require("plugins.ui")
require("plugins.editor")
require("plugins.code")
