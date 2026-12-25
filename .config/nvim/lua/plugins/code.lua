local gh = function(repo) return "https://github.com/" .. repo end

-- After nvim-treesitter updates, update its language parsers too
vim.api.nvim_create_autocmd("PackChanged", {
	callback = function(ev)
		if ev.data.spec.name == "nvim-treesitter" and ev.data.kind == "update" then
			if not ev.data.active then vim.cmd.packadd("nvim-treesitter") end
			vim.cmd("TSUpdate")
		end
	end,
})

vim.pack.add({
	{ src = gh("nvim-treesitter/nvim-treesitter"), version = "main" },
	gh("neovim/nvim-lspconfig"),
	{ src = gh("saghen/blink.cmp"), version = vim.version.range("1.*") },
	gh("rafamadriz/friendly-snippets"),
	gh("stevearc/conform.nvim"),
	gh("MeanderingProgrammer/render-markdown.nvim"),
}, { confirm = false })

-- ── Syntax colors ───────────────────────────────────────
local parsers = {
	"bash", "c", "css", "diff", "fish", "gitcommit", "html", "javascript", "json", "lua", "luadoc",
	"markdown", "markdown_inline", "pascal", "python", "qmljs", "query", "regex", "toml", "tsx",
	"typescript", "vim", "vimdoc", "xml", "yaml",
}
if vim.fn.executable("tree-sitter") == 1 then require("nvim-treesitter").install(parsers) end
vim.api.nvim_create_autocmd("FileType", {
	callback = function(ev) pcall(vim.treesitter.start, ev.buf) end, -- no parser? normal colors
})

-- ── Completion ──────────────────────────────────────────
-- Ctrl+n / Ctrl+p choose, Ctrl+y accepts, Ctrl+e closes, Tab jumps through snippets
require("blink.cmp").setup({
	keymap = { preset = "default" },
	completion = { documentation = { auto_show = true, auto_show_delay_ms = 300 } },
	signature = { enabled = true },
	sources = { default = { "lsp", "path", "snippets", "buffer" } },
	fuzzy = { implementation = "lua" },
})

-- ── Language servers: errors, go to definition, rename ──
vim.lsp.config("*", { capabilities = require("blink.cmp").get_lsp_capabilities() })
vim.lsp.config("lua_ls", {
	settings = {
		Lua = {
			runtime = { version = "LuaJIT" },
			diagnostics = { globals = { "vim", "hl", "Snacks", "MiniIcons", "ya", "cx", "ui", "th", "Linemode" } },
			workspace = { checkThirdParty = false, library = { vim.env.VIMRUNTIME, "/usr/share/hypr/stubs" } },
			telemetry = { enable = false },
		},
	},
})
-- Only the ones that are installed get switched on
local servers = {
	lua_ls = "lua-language-server",
	pyright = "pyright-langserver",
	ruff = "ruff",
	bashls = "bash-language-server",
	ts_ls = "typescript-language-server",
	html = "vscode-html-language-server",
	cssls = "vscode-css-language-server",
	jsonls = "vscode-json-language-server",
	marksman = "marksman",
}
for name, program in pairs(servers) do
	if vim.fn.executable(program) == 1 then vim.lsp.enable(name) end
end

-- Neovim's own keys: K docs, grn rename, gra fix, grr where used, ]d next error
local map = function(keys, fn, desc) vim.keymap.set("n", keys, fn, { desc = desc }) end
map("gd", function() Snacks.picker.lsp_definitions() end, "Go to definition")
map("<leader>cs", function() Snacks.picker.lsp_symbols() end, "Functions in this file")
map("<leader>cd", vim.diagnostic.open_float, "Explain this error")
map("<leader>ca", vim.lsp.buf.code_action, "Fix / actions")
map("<leader>cr", vim.lsp.buf.rename, "Rename everywhere")

-- ── Formatting (only when you ask, it never touches files by itself) ──
require("conform").setup({
	formatters_by_ft = {
		lua = { "stylua" },
		python = { "ruff_format" },
		sh = { "shfmt" },
		bash = { "shfmt" },
		fish = { "fish_indent" },
		javascript = { "prettier" },
		typescript = { "prettier" },
		html = { "prettier" },
		css = { "prettier" },
		json = { "prettier" },
		yaml = { "prettier" },
		markdown = { "prettier" },
	},
})
vim.keymap.set({ "n", "x" }, "<leader>cf", function() require("conform").format({ lsp_format = "fallback" }) end, { desc = "Tidy up formatting" })

-- Markdown shown nicely while you're not typing on that line
require("render-markdown").setup({ completions = { lsp = { enabled = true } } })
