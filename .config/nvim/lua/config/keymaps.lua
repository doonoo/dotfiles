-- General shortcuts. Ones that belong to a plugin sit next to that plugin.
local map = vim.keymap.set

map("n", "<Esc>", "<cmd>nohlsearch<cr>", { desc = "Clear search highlight" })
map({ "n", "i", "x" }, "<C-s>", "<cmd>write<cr><esc>", { desc = "Save" })
map("n", "<leader>w", "<cmd>write<cr>", { desc = "Save" })
map("n", "<leader>q", "<cmd>quit<cr>", { desc = "Quit window" })
map("n", "<leader>Q", "<cmd>qall<cr>", { desc = "Quit everything" })

-- Move between splits
map("n", "<C-h>", "<C-w>h", { desc = "Split left" })
map("n", "<C-j>", "<C-w>j", { desc = "Split below" })
map("n", "<C-k>", "<C-w>k", { desc = "Split above" })
map("n", "<C-l>", "<C-w>l", { desc = "Split right" })
map("n", "<leader>|", "<cmd>vsplit<cr>", { desc = "Split side by side" })
map("n", "<leader>_", "<cmd>split<cr>", { desc = "Split top and bottom" })

-- Open files (buffers)
map("n", "<S-h>", "<cmd>bprevious<cr>", { desc = "Previous file" })
map("n", "<S-l>", "<cmd>bnext<cr>", { desc = "Next file" })

-- Move selected lines up/down, keep the selection while indenting
map("x", "J", ":m '>+1<cr>gv=gv", { desc = "Move selection down", silent = true })
map("x", "K", ":m '<-2<cr>gv=gv", { desc = "Move selection up", silent = true })
map("x", "<", "<gv")
map("x", ">", ">gv")

-- Keep the cursor centered on big jumps
map("n", "<C-d>", "<C-d>zz")
map("n", "<C-u>", "<C-u>zz")

-- Learning
map("n", "<leader>hl", "<cmd>edit " .. vim.fn.stdpath("config") .. "/LEARN.md<cr>", { desc = "Practice plan + cheat sheet" })
map("n", "<leader>ht", "<cmd>Tutor<cr>", { desc = "Interactive tutorial (30 min)" })
map("n", "<leader>hr", function() vim.notify(require("config.tips").random(), vim.log.levels.INFO, { title = "Tip" }) end, { desc = "Random tip" })
map("n", "<leader>hu", function() vim.pack.update() end, { desc = "Update plugins (:write accepts, :quit cancels)" })
