-- One tip per day on the start screen. Add your own!
local M = {}

M.list = {
	"ciw changes the word under the cursor. c = change, iw = inner word.",
	'ci" changes everything inside the quotes. Works with ( [ { too.',
	". repeats your last change. Make an edit once, then move and press .",
	"f followed by a letter jumps to it on this line. ; goes to the next one.",
	"5j moves down 5 lines. The numbers on the left tell you how many.",
	"* searches for the word under the cursor. n = next, N = previous.",
	"u undoes, Ctrl+r redoes. Undo even survives closing the file.",
	"A starts typing at the end of the line, I at the start.",
	"o opens a new line below and starts typing, O does it above.",
	"dd cuts a line, p pastes it below. ddp swaps two lines.",
	"dt, deletes up to the next comma. t means 'until'.",
	"gcc comments a line out. In visual mode, gc does the selection.",
	"% jumps between matching brackets.",
	"Ctrl+o jumps back to where you were, Ctrl+i goes forward.",
	"vip selects the whole paragraph. Then try > to indent it.",
	"gd jumps to where something is defined. Ctrl+o comes back.",
	"K shows the documentation for what is under the cursor.",
	"grn renames a variable everywhere it is used.",
	"]d jumps to the next error or warning, [d to the previous one.",
	'gsaiw" puts quotes around a word. gsd" removes them.',
	":%s/old/new/g replaces in the whole file, with a live preview.",
	"qa records a macro into a, q stops, @a plays it, @@ plays it again.",
	"Ctrl+v selects a column. Then I, type something, Esc: it lands on every line.",
	"zz puts the current line in the middle of the screen.",
	"w and b move by word. e goes to the end of a word.",
	"0 goes to the start of the line, $ to the end, ^ to the first letter.",
	"{ and } jump between paragraphs or blocks of code.",
	"Forgot a shortcut? Press Space and wait: a menu appears.",
	"Space s k searches every shortcut. Space s h searches the manual.",
	"Pattern: action + motion. d (delete) + w (word) = dw. Mix and match!",
}

function M.today() return M.list[os.date("*t").yday % #M.list + 1] end
function M.random() return M.list[math.random(#M.list)] end

return M
