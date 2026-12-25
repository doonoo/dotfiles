-- Try `:help 'number'` (with the quotes) to read about any of these.
local o = vim.opt

-- Looks
o.number = true
o.relativenumber = true -- shows how far away each line is, so you can type 5j
o.cursorline = true
o.signcolumn = "yes"
o.termguicolors = true
o.showmode = false -- the status bar already shows it
o.scrolloff = 8 -- keep some lines visible above/below the cursor
o.wrap = false
o.winborder = "rounded"
o.list = true
o.listchars = { tab = "  ", trail = "·", nbsp = "␣" }
o.fillchars = { eob = " " }

-- Tabs: 4 spaces unless the file already uses something else (.editorconfig works too)
o.expandtab = true
o.shiftwidth = 4
o.tabstop = 4
o.smartindent = true
o.breakindent = true

-- Searching: ignores capitals unless you type one
o.ignorecase = true
o.smartcase = true
o.inccommand = "split" -- live preview of :s/old/new

-- Behavior
o.mouse = "a"
o.clipboard = "unnamedplus" -- y and p use the normal clipboard
o.undofile = true -- undo still works after closing the file
o.confirm = true -- ask instead of failing on unsaved changes
o.splitright = true
o.splitbelow = true
o.updatetime = 250
o.timeoutlen = 400

-- Unused language bridges, switched off to keep :checkhealth quiet
for _, p in ipairs({ "perl", "ruby", "node", "python3" }) do
	vim.g["loaded_" .. p .. "_provider"] = 0
end

vim.diagnostic.config({
	severity_sort = true,
	virtual_text = { spacing = 2, prefix = "●" },
	float = { source = true },
})
