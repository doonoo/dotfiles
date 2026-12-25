local gh = function(repo) return "https://github.com/" .. repo end
vim.pack.add({
	{ src = gh("catppuccin/nvim"), name = "catppuccin" },
	gh("nvim-mini/mini.nvim"),
	gh("nvim-lualine/lualine.nvim"),
	gh("folke/which-key.nvim"),
	gh("folke/snacks.nvim"),
}, { confirm = false })

-- Icons (other plugins ask for nvim-web-devicons; this answers instead)
require("mini.icons").setup()
MiniIcons.mock_nvim_web_devicons()

-- Catppuccin Mocha, with the pinks turned into purple/blue
require("catppuccin").setup({
	flavour = "mocha",
	transparent_background = true, -- lets kitty's blur through
	color_overrides = {
		mocha = { pink = "#cba6f7", flamingo = "#b4befe", rosewater = "#b4befe", maroon = "#89b4fa" },
	},
	-- Purple/blue headings and bold text instead of the default pinkish red
	custom_highlights = function(c)
		local hl = {
			["@variable.builtin"] = { fg = c.lavender, italic = true },
			["@markup.strong"] = { fg = c.lavender, bold = true },
		}
		local u = require("catppuccin.utils.colors")
		for i, color in ipairs({ c.mauve, c.blue, c.lavender, c.sapphire, c.mauve, c.blue }) do
			hl["@markup.heading." .. i .. ".markdown"] = { fg = color, bold = true }
			hl["RenderMarkdownH" .. i] = { fg = color, bold = true }
			hl["RenderMarkdownH" .. i .. "Bg"] = { bg = u.blend(color, c.base, 0.18) }
		end
		return hl
	end,
	integrations = {
		blink_cmp = true,
		gitsigns = true,
		mini = { enabled = true },
		render_markdown = true,
		snacks = { enabled = true },
		which_key = true,
	},
})
vim.cmd.colorscheme("catppuccin-mocha")

require("lualine").setup({
	options = {
		theme = "auto",
		globalstatus = true,
		section_separators = { left = vim.fn.nr2char(0xe0b4), right = vim.fn.nr2char(0xe0b6) },
		component_separators = "",
		disabled_filetypes = { statusline = { "snacks_dashboard" } },
	},
	sections = {
		lualine_b = { "branch", "diff" },
		lualine_c = { { "filename", path = 1 }, "diagnostics" },
		lualine_x = { "searchcount", "filetype" },
	},
})

-- Press Space (or g, z, ], ...) and wait: shows what you can press next
require("which-key").setup({
	preset = "modern",
	delay = 300,
	spec = {
		{ "<leader>f", group = "find files" },
		{ "<leader>s", group = "search" },
		{ "<leader>g", group = "git" },
		{ "<leader>c", group = "code" },
		{ "<leader>b", group = "open file" },
		{ "<leader>u", group = "turn on/off" },
		{ "<leader>h", group = "help me learn" },
		{ "gs", group = "surround" },
		{ "gr", group = "code actions" },
	},
})

local icon = vim.fn.nr2char
require("snacks").setup({
	bigfile = { enabled = true },
	quickfile = { enabled = true },
	indent = { enabled = true, animate = { enabled = false } },
	input = { enabled = true },
	notifier = { enabled = true, timeout = 4000 },
	styles = { notification = { wo = { wrap = true } } }, -- show long messages in full
	picker = { enabled = true },
	explorer = { enabled = true },
	statuscolumn = { enabled = true },
	words = { enabled = true },
	dashboard = {
		enabled = true,
		preset = {
			header = "N E O V I M",
			keys = {
				{ icon = icon(0xf002) .. " ", key = "f", desc = "Find file", action = ":lua Snacks.picker.files()" },
				{ icon = icon(0xf017) .. " ", key = "r", desc = "Recent files", action = ":lua Snacks.picker.recent()" },
				{ icon = icon(0xf07b) .. " ", key = "y", desc = "Browse with yazi", action = ":Yazi cwd" },
				{ icon = icon(0xf15b) .. " ", key = "n", desc = "New file", action = ":ene | startinsert" },
				{ icon = icon(0xf19d) .. " ", key = "l", desc = "Practice plan", action = ":e " .. vim.fn.stdpath("config") .. "/LEARN.md" },
				{ icon = icon(0xf11b) .. " ", key = "t", desc = "Tutorial (30 min)", action = ":Tutor" },
				{ icon = icon(0xf013) .. " ", key = "c", desc = "My config", action = ":lua Snacks.picker.files({ cwd = vim.fn.stdpath('config') })" },
				{ icon = icon(0xf011) .. " ", key = "q", desc = "Quit", action = ":qa" },
			},
		},
		sections = {
			{ section = "header" },
			{ section = "keys", gap = 1, padding = 2 },
			{ icon = icon(0xf017) .. " ", title = "Recent", section = "recent_files", indent = 2, padding = 2 },
			function()
				return { text = { { "Tip of the day\n", hl = "SnacksDashboardTitle" }, { require("config.tips").today(), hl = "SnacksDashboardDesc" } }, align = "center" }
			end,
		},
	},
})

Snacks.toggle.option("wrap", { name = "Line wrap" }):map("<leader>uw")
Snacks.toggle.option("spell", { name = "Spelling" }):map("<leader>us")
Snacks.toggle.option("relativenumber", { name = "Relative numbers" }):map("<leader>ur")
Snacks.toggle.diagnostics():map("<leader>ud")
Snacks.toggle.zen():map("<leader>uz")
