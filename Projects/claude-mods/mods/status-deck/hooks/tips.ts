/** [keys, what they do]. Mostly built-in Neovim, plus a few from this setup (Space is the leader key). */
export const TIPS: readonly [string, string][] = [
  ['ciw', 'change the word you are on'], ['ci"', 'change what is inside the quotes'], ['ci(', 'change what is inside the brackets'],
  ['dd', 'cut a line, then p to paste it'], ['yy', 'copy a line'], ['.', 'repeat your last change'], ['u', 'undo, and Ctrl+r to redo'],
  ['w / b', 'jump a word forward / back'], ['gg / G', 'go to the top / bottom of the file'], ['A', 'start typing at the end of the line'],
  ['I', 'start typing at the start of the line'], ['o / O', 'open a new line below / above'], ['f then a letter', 'jump to that letter on the line, ; for the next'],
  ['/word', 'search, then n for the next match'], ['*', 'find the word under the cursor again'], ['%', 'jump to the matching bracket'],
  ['0 / $', 'go to the start / end of the line'], ['dap', 'delete a whole paragraph'], ['yiw', 'copy the word you are on'], ['D', 'delete to the end of the line'],
  ['C', 'change to the end of the line'], ['J', 'join this line with the next'], ['~', 'switch between capital and small'], ['>> / <<', 'indent / un-indent a line'],
  ['Ctrl+d / Ctrl+u', 'move half a page down / up'], ['zz', 'put the current line in the middle'], ['Ctrl+o', 'go back to where you were'], ['V', 'select whole lines'],
  ['Ctrl+v', 'select a column'], ['gcc', 'turn a line into a comment, or back'], ['qa ... q, then @a', 'record keys and play them back'], ['5j', 'go down 5 lines'],
  [':%s/old/new/g', 'replace everywhere in the file'], ['ma then `a', 'mark a spot, then jump back to it'], ['gd', 'go to where something is defined'], ['K', 'show help for what is under the cursor'],
  ['grn', 'rename something everywhere'], [']d', 'jump to the next error'], ['Space Space', 'find a file'], ['Space /', 'search text in all files'],
  ['Space y', 'open yazi'], ['Space g g', 'open lazygit'], ['Space e', 'show the file tree'], ['Space s k', 'look up any shortcut'],
  ['Shift+h / Shift+l', 'switch between open files'], ['Space h l', 'open your practice plan'],
]
