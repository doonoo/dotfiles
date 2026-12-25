local au = vim.api.nvim_create_autocmd
local group = vim.api.nvim_create_augroup("my_config", { clear = true })

-- Flash what you just copied
au("TextYankPost", { group = group, callback = function() vim.hl.hl_op() end })

-- Reopen files where you left off
au("BufReadPost", {
	group = group,
	callback = function(ev)
		local mark = vim.api.nvim_buf_get_mark(ev.buf, '"')
		if vim.bo[ev.buf].filetype ~= "gitcommit" and mark[1] > 0 and mark[1] <= vim.api.nvim_buf_line_count(ev.buf) then
			pcall(vim.api.nvim_win_set_cursor, 0, mark)
		end
	end,
})

-- Wrap long lines in text files
au("FileType", {
	group = group,
	pattern = { "markdown", "text", "gitcommit" },
	callback = function()
		vim.opt_local.wrap = true
		vim.opt_local.linebreak = true
	end,
})
