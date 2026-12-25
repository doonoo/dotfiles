# Getting good at Neovim

The big idea: keys are a **language**. An action plus a motion makes a command.

| Action       | +  | Motion               | =  | Result                  |
| ------------ | -- | -------------------- | -- | ----------------------- |
| `d` delete   |    | `w` word             |    | `dw` delete a word      |
| `c` change   |    | `i"` inside quotes   |    | `ci"` change the quotes |
| `y` copy     |    | `ip` this paragraph  |    | `yip` copy a paragraph  |

Learn 5 actions and 10 motions and you know 50 commands.

## The modes

- **Normal**: moving and editing. You live here. `Esc` always brings you back.
- **Insert**: typing. Get in with `i`, get out with `Esc`.
- **Visual**: selecting. `v` letters, `V` lines, `Ctrl+v` columns.
- **Command**: starts with `:`. `:w` saves, `:q` quits, `:q!` quits without saving.

Lost? Press `Esc` twice. Broke something? `u` undoes it.

## The plan

Do one step until it feels boring, then take the next. Ten minutes a day is plenty.

### Step 1: survive

- [ ] Do the tutorial: `Space h t`
- [ ] Move with `h j k l`, and by word with `w` and `b`
- [ ] `i` `a` `o` to start typing, `Esc` to stop
- [ ] `dd` cut line, `yy` copy line, `p` paste, `u` undo
- [ ] `Space w` save, `Space q` quit

### Step 2: stop holding down keys

- [ ] `f` + letter to jump on a line, `;` to repeat
- [ ] `5j` / `5k` using the numbers on the left
- [ ] `/word` then `n` to search
- [ ] `gg` top, `G` bottom, `Ctrl+d` / `Ctrl+u` half a page
- [ ] `A` type at end of line, `I` at the start

### Step 3: speak the language

- [ ] `ciw` change word, `ci"` in quotes, `ci(` in brackets
- [ ] `dap` delete a paragraph, `yiw` copy a word
- [ ] `.` repeat the last change (the best key in Vim)
- [ ] `gcc` comment a line out
- [ ] `gsaiw"` put quotes around a word

### Step 4: get around a project

- [ ] `Space Space` find a file, `Space /` search text everywhere
- [ ] `gd` go to definition, `Ctrl+o` jump back
- [ ] `K` show docs, `grn` rename, `]d` next error
- [ ] `Shift+h` / `Shift+l` switch files, `Space y` yazi
- [ ] `Space g g` lazygit

### Step 5: show off

- [ ] Macros: `qa` record, `q` stop, `@a` play
- [ ] `Ctrl+v` column editing
- [ ] `:%s/old/new/g` replace with live preview
- [ ] Add your own shortcut in `lua/config/keymaps.lua`

## Help is built in

- Press `Space` and wait: a menu shows what you can do.
- `Space s k` search shortcuts, `Space s h` search the manual.
- `Space h r` random tip. A new one shows on the start screen every day.
- The habit coach suggests faster keys as you work. `Space u h` turns it off.

Tick a box: put the cursor on `[ ]` and type `f rx`.
