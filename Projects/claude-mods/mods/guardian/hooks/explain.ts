import { parse, unwrap } from './parse.js'

export type Risk = 'safe' | 'changes' | 'careful'
export type Line = { cmd: string; text: string; risk: Risk }

// [what it does, how risky]. A key with a space also matches the word after the command.
const S: Risk = 'safe', C: Risk = 'changes', X: Risk = 'careful'
const WORDS: Record<string, [string, Risk]> = {
  ls: ['lists the files in a folder', S], eza: ['lists the files in a folder', S], tree: ['shows folders as a tree', S], pwd: ['shows which folder you are in', S],
  cd: ['moves into a folder', S], cat: ['prints a file', S], bat: ['prints a file with colors', S], head: ['shows the first lines', S], tail: ['shows the last lines', S],
  less: ['opens a file to read', S], grep: ['searches for text', S], rg: ['searches for text in files', S], find: ['looks for files', S], fd: ['looks for files', S],
  wc: ['counts lines or words', S], sort: ['sorts lines', S], uniq: ['removes repeated lines', S], cut: ['keeps part of each line', S], tr: ['swaps characters', S],
  awk: ['picks out or reshapes text', S], jq: ['reads JSON data', S], diff: ['compares two files', S], echo: ['prints text', S], printf: ['prints text', S],
  date: ['shows the date and time', S], sleep: ['waits', S], which: ['shows where a program is', S], type: ['shows what a command is', S], file: ['tells what kind of file it is', S],
  stat: ['shows details of a file', S], du: ['shows how much space folders use', S], df: ['shows free disk space', S], free: ['shows memory use', S], ps: ['lists running programs', S],
  pgrep: ['looks for a running program', S], btop: ['shows what is running', S], uname: ['shows the system version', S], lsblk: ['lists disks', S], lspci: ['lists hardware', S], lsusb: ['lists USB devices', S],
  journalctl: ['reads system logs', S], dmesg: ['reads hardware logs', S], man: ['opens the manual', S], test: ['checks a condition', S], '[': ['checks a condition', S], true: ['does nothing', S],
  grim: ['takes a screenshot', S], playerctl: ['controls music', S], ping: ['checks if a site answers', S], xargs: ['runs a command on each result', C],
  cp: ['copies files', C], mv: ['moves or renames files', C], mkdir: ['makes a folder', C], touch: ['makes an empty file', C], ln: ['makes a link to a file', C],
  tee: ['saves text into a file', C], sed: ['finds and replaces text', S], chmod: ['changes who can open or run a file', C], chown: ['changes who owns a file', X],
  rm: ['deletes files for good (not to the trash)', X], rmdir: ['deletes an empty folder', C], shred: ['destroys a file for good', X], dd: ['copies raw data, can overwrite a disk', X],
  tar: ['packs or unpacks an archive', C], unzip: ['unpacks a zip', C], zip: ['makes a zip', C], curl: ['talks to a website', C], wget: ['downloads a file', C],
  ssh: ['connects to another computer', X], scp: ['copies files to or from another computer', X], rsync: ['syncs files between places', C],
  kill: ['stops a program', C], pkill: ['stops programs by name', C], killall: ['stops programs by name', C], reboot: ['restarts the computer', X], shutdown: ['turns the computer off', X], poweroff: ['turns the computer off', X],
  python: ['runs a Python program', C], python3: ['runs a Python program', C], node: ['runs a JavaScript program', C], bash: ['runs a shell script', C], sh: ['runs a shell script', C], fish: ['runs a fish script', C],
  nvim: ['opens Neovim', S], nano: ['opens a text editor', S], make: ['builds a project', C], 'notify-send': ['shows a notification', S],
  'pacman -S': ['installs programs', C], 'pacman -Sy': ['installs programs', C], 'pacman -Syu': ['updates the whole system', C], 'pacman -R': ['removes programs', X], 'pacman -Q': ['lists installed programs', S], 'pacman -Ss': ['searches for programs', S], 'pacman -Si': ['shows details of a program', S],
  'git status': ['shows what changed', S], 'git diff': ['shows the exact changes', S], 'git log': ['shows past saves', S], 'git show': ['shows one save', S], 'git add': ['picks changes to save', C], 'git commit': ['saves a snapshot of your changes', C],
  'git push': ['uploads your commits', C], 'git pull': ['downloads new commits', C], 'git fetch': ['checks for new commits', S], 'git clone': ['downloads a project', C], 'git checkout': ['switches version, can undo unsaved changes', C], 'git switch': ['switches branch', C], 'git branch': ['lists or edits branches', S],
  'git merge': ['joins two branches', C], 'git rebase': ['rewrites recent commits', X], 'git reset': ['undoes commits or picked changes', X], 'git clean': ['deletes untracked files', X], 'git stash': ['puts changes aside', C], 'git restore': ['undoes changes to files', X], 'git rm': ['deletes files from the project', X],
  'systemctl status': ['shows if a service is running', S], 'systemctl start': ['starts a service', C], 'systemctl stop': ['stops a service', C], 'systemctl restart': ['restarts a service', C], 'systemctl enable': ['makes a service start at boot', C], 'systemctl disable': ['stops a service starting at boot', C],
  'npm install': ['downloads code packages', C], 'npm run': ["runs one of the project's scripts", C], 'npm test': ["runs the project's tests", C], npx: ['downloads and runs a tool', C], 'pip install': ['installs Python packages', C],
  'gh pr': ['works with GitHub pull requests', C], 'gh issue': ['works with GitHub issues', C], 'gh repo': ['works with a GitHub repository', C], 'gh api': ['talks to GitHub', C],
  'hyprctl reload': ['reloads your desktop settings', C], 'hyprctl dispatch': ['tells your desktop to do something', C], hyprctl: ['asks your desktop for info', S],
  'docker run': ['starts a container', C], 'docker ps': ['lists containers', S], claude: ['runs Claude Code', C], kitty: ['opens a terminal window', C], loginctl: ['shows or manages logins', C],
}

function look(w: string[]): [string, Risk] | undefined {
  const cmd = w[0] === 'paru' || w[0] === 'yay' ? 'pacman' : w[0] ?? ''
  let args = w.slice(1)
  if (cmd === 'git') while (args[0]?.startsWith('-')) args = args.slice(/^(-C|-c)$/.test(args[0]) ? 2 : 1)
  if (cmd === 'systemctl') args = args.filter(a => a !== '--user')
  const sub = args[0] ?? ''
  if (cmd === 'pacman') return WORDS[`pacman ${sub}`] ?? WORDS[`pacman ${sub.slice(0, 3)}`] ?? WORDS[`pacman ${sub.slice(0, 2)}`]
  return WORDS[`${cmd} ${sub}`] ?? WORDS[cmd]
}

/** Each step of a command, in plain words. */
export function explain(command: string): Line[] {
  const out: Line[] = []
  for (const part of parse(command)) {
    const { words: w, admin } = unwrap(part.words)
    const cmd = w[0]
    if (!cmd || /^(fi|done|esac|for|case|in|\}|else)$/.test(cmd)) continue
    let [text, risk] = look(w) ?? ['a program I have no notes on', 'changes' as Risk]
    const flags = w.slice(1).filter(a => a.startsWith('-'))
    const targets = w.slice(1).filter(a => !a.startsWith('-'))
    if (cmd === 'rm' && flags.some(f => /^-[a-zA-Z]*[rR]/.test(f) || f === '--recursive')) text = 'deletes folders and everything in them, for good'
    if (cmd === 'sed' && flags.some(f => /^-[a-zA-Z]*i|^--in-place/.test(f))) { text = 'finds and replaces text, changing the file itself'; risk = 'changes' }
    if (cmd === 'find' && w.includes('-delete')) { text = 'finds files and deletes them'; risk = 'careful' }
    if (cmd === 'curl' && !flags.some(f => /^-[a-zA-Z]*[dFTXoO]|^--(data|form|upload|request|output|json)/.test(f))) risk = 'safe'
    if (cmd === 'rm' || cmd === 'mv' || cmd === 'cp') { const t = targets.slice(0, 3).join(', '); if (t) text += `: ${t}${targets.length > 3 ? ` and ${targets.length - 3} more` : ''}` }
    const saves = part.writes.filter(f => f !== '/dev/null')
    if (saves.length) { text += `, saving into ${saves.join(', ')}`; if (risk === 'safe') risk = 'changes' }
    if (admin) { text += ', with full admin power'; risk = 'careful' }
    const line = { cmd: cmd.length > 18 ? cmd.slice(0, 17) + '…' : cmd, text, risk }
    if (!out.some(l => l.cmd === line.cmd && l.text === line.text)) out.push(line)
  }
  return out
}

export const worst = (lines: Line[]): Risk =>
  lines.some(l => l.risk === 'careful') ? 'careful' : lines.some(l => l.risk === 'changes') ? 'changes' : 'safe'

/** Tools that are not shell commands. */
export function explainTool(tool: string, input: Record<string, unknown>): Line | null {
  const file = String(input.file_path ?? input.notebook_path ?? '')
  switch (tool) {
    case 'Read': return { cmd: 'Read', text: `reads ${file}. Nothing changes`, risk: 'safe' }
    case 'Write': return { cmd: 'Write', text: `creates or replaces the file ${file}`, risk: 'changes' }
    case 'Edit': case 'NotebookEdit': return { cmd: 'Edit', text: `changes part of ${file}`, risk: 'changes' }
    case 'WebFetch': return { cmd: 'WebFetch', text: `reads a web page: ${String(input.url ?? '')}`, risk: 'safe' }
    case 'WebSearch': return { cmd: 'WebSearch', text: 'searches the web', risk: 'safe' }
    case 'Agent': return { cmd: 'Agent', text: 'starts a helper Claude, which uses more of your plan', risk: 'changes' }
  }
  const mcp = /^mcp__(.+?)__(.+)$/.exec(tool)
  if (mcp) return { cmd: mcp[1]!.replace(/_/g, ' '), text: `uses a connected app to: ${mcp[2]!.replace(/[_-]/g, ' ')}`, risk: /delete|remove|send|trash|publish|pay|forward|share/i.test(mcp[2]!) ? 'careful' : 'changes' }
  return null
}
