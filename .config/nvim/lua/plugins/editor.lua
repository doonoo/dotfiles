local gh = function(repo) return "https://github.com/" .. repo end
vim.pack.add({
	gh("nvim-lua/plenary.nvim"), -- needed by yazi.nvim
	gh("mikavilpas/yazi.nvim"),
	gh("lewis6991/gitsigns.nvim"),
	gh("MunifTanjim/nui.nvim"), -- needed by hardtime
	gh("m4xshen/hardtime.nvim"),
}, { confirm = false })

local map = function(keys, fn, desc, mode) vim.keymap.set(mode or "n", keys, fn, { desc = desc }) end
local pick = function(name, opts) return function() Snacks.picker[name](opts) end end

-- Finding things (snacks picker). Inside: type to filter, Enter opens, Esc Esc closes
map("<leader><space>", pick("smart"), "Find file (smart)")
map("<leader>/", pick("grep"), "Search text in all files")
map("<leader>,", pick("buffers"), "Switch open file")
map("<leader>ff", pick("files"), "Files here")
map("<leader>fr", pick("recent"), "Recent files")
map("<leader>fc", function() Snacks.picker.files({ cwd = vim.fn.stdpath("config") }) end, "My Neovim config")
map("<leader>fh", function() Snacks.picker.files({ cwd = vim.fn.expand("~/.config/hypr") }) end, "Hyprland config")
map("<leader>fp", pick("projects"), "Projects")
map("<leader>sb", pick("lines"), "Text in this file")
map("<leader>sw", pick("grep_word"), "Word under cursor, everywhere", { "n", "x" })
map("<leader>sk", pick("keymaps"), "Shortcuts")
map("<leader>sh", pick("help"), "Manual")
map("<leader>sd", pick("diagnostics"), "Errors and warnings")
map("<leader>su", pick("undo"), "Undo history")
map("<leader>sr", pick("resume"), "Reopen last search")
map("<leader>bd", function() Snacks.bufdelete() end, "Close this file")

-- File browsing
map("<leader>e", function() Snacks.explorer() end, "File tree")
require("yazi").setup({ open_for_directories = false })
map("<leader>y", "<cmd>Yazi<cr>", "Yazi at this file")

-- Git
map("<leader>gg", function()
	if vim.fn.executable("lazygit") == 1 then Snacks.lazygit() else vim.notify("lazygit is not installed") end
end, "Lazygit")
map("<leader>gl", pick("git_log_file"), "History of this file")
map("<leader>gs", pick("git_status"), "Changed files")
require("gitsigns").setup({
	on_attach = function(buf)
		local gs = require("gitsigns")
		local bmap = function(keys, fn, desc) vim.keymap.set("n", keys, fn, { buffer = buf, desc = desc }) end
		bmap("]h", function() gs.nav_hunk("next") end, "Next git change")
		bmap("[h", function() gs.nav_hunk("prev") end, "Previous git change")
		bmap("<leader>gp", gs.preview_hunk, "Preview change")
		bmap("<leader>gr", gs.reset_hunk, "Undo this change")
		bmap("<leader>gb", gs.blame_line, "Who changed this line")
	end,
})

-- More text objects (ciq = change in any quotes, daf = delete a function call)
require("mini.ai").setup()
-- Surround: gsaiw" adds, gsd" deletes, gsr"' replaces
require("mini.surround").setup({
	mappings = {
		add = "gsa", delete = "gsd", replace = "gsr", find = "gsf", find_left = "gsF", highlight = "gsh",
	},
})
require("mini.pairs").setup() -- closes brackets and quotes for you

-- Habit coach: suggests a faster way when you do something the slow way.
-- It only gives hints, nothing is blocked. Space u h turns it off/on.
require("hardtime").setup({
	restriction_mode = "hint",
	disable_mouse = false,
	disabled_keys = { ["<Up>"] = false, ["<Down>"] = false, ["<Left>"] = false, ["<Right>"] = false },
})
map("<leader>uh", "<cmd>Hardtime toggle<cr>", "Habit coach")
