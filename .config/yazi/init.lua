-- Rounded border around the three columns
require("full-border"):setup { set = "rounded" }

-- Git status letters next to files
require("git"):setup { order = 1500 }

-- Right-hand column text: size + when it was last changed
function Linemode:size_and_mtime()
	local t = math.floor(self._file.cha.mtime or 0)
	local when = ""
	if t > 0 then
		when = os.date(os.date("%Y", t) == os.date("%Y") and "%b %d %H:%M" or "%b %d  %Y", t)
	end
	local size = self._file:size()
	return string.format("%s  %s", size and ya.readable_size(size) or "", when)
end

-- Enter / Right opens every selected file, not just the highlighted one
require("smart-enter"):setup { open_multi = true }
