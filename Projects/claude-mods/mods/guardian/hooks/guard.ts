import { parse, unwrap } from './parse.js'

export type Verdict = { act: 'deny' | 'ask'; why: string } | null

const SHELLS = new Set(['sh', 'bash', 'zsh', 'fish', 'dash'])
const SYSTEM = /^\/(bin|boot|dev|efi|etc|home|lib|lib64|opt|proc|root|run|sbin|srv|sys|usr|var)?(\/\*)?$/
const DISK = /^\/dev\/(sd|nvme|hd|vd|mmcblk|disk\/|mapper\/|dm-)/

/** Turn a word into a full path, as far as that can be known without running anything. */
function full(word: string, cwd: string, home: string): string {
  let p = word.replace(/^~(?=\/|$)/, home).replace(/\$\{?HOME\}?/g, home).replace(/\$\{?PWD\}?/g, cwd)
  if (!p.startsWith('/')) p = `${cwd}/${p}`
  const out: string[] = []
  for (const s of p.split('/')) { if (s === '' || s === '.') continue; if (s === '..') out.pop(); else out.push(s) }
  return '/' + out.join('/')
}

function precious(path: string, home: string): string | null {
  if (path === home || path === `${home}/*` || path === `${home}/.*`) return 'your whole home folder'
  if (SYSTEM.test(path)) return `a system folder (${path})`
  for (const d of ['.config', '.ssh', '.gnupg', '.dotfiles', '.local', '.claude', 'Documents', 'Pictures', 'Projects'])
    if (path === `${home}/${d}` || path === `${home}/${d}/*`) return `everything in ~/${d}`
  return null
}

/** Is this command dangerous? null means nothing was spotted. */
export function check(command: string, start: string, home: string, depth = 0): Verdict {
  let cwd = start, ask: Verdict = null
  if (/:\s*\(\)\s*\{\s*:\s*\|\s*:/.test(command)) return { act: 'deny', why: 'This is a "fork bomb": it freezes the computer.' }
  const parts = parse(command)
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]!
    const { words: w } = unwrap(part.words)
    const cmd = w[0] ?? '', args = w.slice(1)
    const flags = args.filter(a => a.startsWith('-')), rest = args.filter(a => !a.startsWith('-'))
    const has = (short: string, long: string) => flags.some(f => f === `--${long}` || (/^-[^-]/.test(f) && f.includes(short)))

    for (const t of part.writes) if (DISK.test(t)) return { act: 'deny', why: `This writes straight onto a disk (${t}) and destroys what is on it.` }
    if (cmd === 'cd') { cwd = full(rest[0] ?? '~', cwd, home); continue }

    if (cmd === 'rm' && (has('r', 'recursive') || has('R', 'recursive')))
      for (const t of rest) {
        const what = precious(full(t, cwd, home), home)
        if (what) return { act: 'deny', why: `This deletes ${what}, and there is no undo.` }
      }
    if (cmd === 'find' && (args.includes('-delete') || /\brm\b/.test(args.join(' '))) && !args.some(a => /^-(i?name|i?path|i?regex|mtime|mmin|size|empty|newer)/.test(a))) {
      const what = precious(full(rest[0] ?? '.', cwd, home), home)
      if (what) return { act: 'deny', why: `This deletes ${what}, and there is no undo.` }
    }
    if ((cmd === 'chmod' || cmd === 'chown') && has('R', 'recursive'))
      for (const t of rest.slice(1)) {
        const p = full(t, cwd, home)
        if (p === home || SYSTEM.test(p)) return { act: 'deny', why: `This changes who can open every file in ${p}, which can break logging in or the whole system.` }
      }
    if (/^mkfs(\.|$)/.test(cmd) || cmd === 'wipefs' || cmd === 'blkdiscard') return { act: 'deny', why: 'This erases a disk or partition.' }
    if (cmd === 'dd') { const of = args.find(a => a.startsWith('of=')); if (of && DISK.test(of.slice(3))) return { act: 'deny', why: `This writes straight onto a disk (${of.slice(3)}) and destroys what is on it.` } }
    if ((cmd === 'shred' || cmd === 'tee' || cmd === 'cp') && rest.some(t => DISK.test(t)) && (cmd !== 'cp' || DISK.test(rest[rest.length - 1]!)))
      return { act: 'deny', why: 'This overwrites a disk.' }

    if (SHELLS.has(cmd) || cmd === 'eval') {
      const at = args.findIndex(a => /^-[a-z]*c$/.test(a))
      const inner = cmd === 'eval' ? args.join(' ') : at >= 0 ? args[at + 1] : undefined
      if (inner && depth < 3) { const v = check(inner, cwd, home, depth + 1); if (v?.act === 'deny') return v; ask ??= v }
      if (part.piped && at < 0) {
        const from = unwrap(parts[i - 1]?.words ?? []).words[0]
        if (from === 'curl' || from === 'wget') ask ??= { act: 'ask', why: 'This downloads a script from the internet and runs it right away, unread.' }
      }
    }
    if (cmd === 'git') {
      const g = [...args]
      while (g.length && g[0]!.startsWith('-')) g.splice(0, /^(-C|-c|--git-dir|--work-tree)$/.test(g[0]!) ? 2 : 1)
      const sub = g[0], more = g.slice(1)
      if (sub === 'push' && more.some(a => /^--force/.test(a) || /^-[a-z]*f/.test(a) || /^\+/.test(a) || a === '--mirror'))
        ask ??= { act: 'ask', why: 'This force-pushes: it replaces the history on GitHub, and saved work there can be lost.' }
      if (sub === 'reset' && more.includes('--hard')) ask ??= { act: 'ask', why: 'This throws away changes that were not committed.' }
      if (sub === 'clean' && more.some(a => /^-[a-zA-Z]*f/.test(a) || a === '--force')) ask ??= { act: 'ask', why: 'This deletes every file git is not tracking.' }
    }
    if ((cmd === 'pacman' || cmd === 'paru' || cmd === 'yay') && flags.some(f => /^-R[a-z]*(dd|c)/.test(f)))
      ask ??= { act: 'ask', why: 'This removes packages that other programs may need.' }
    if (cmd === 'btrfs' && args.includes('delete') || cmd === 'snapper' && args.some(a => a === 'delete' || a === 'remove'))
      ask ??= { act: 'ask', why: 'This deletes system snapshots, your way back if an update breaks something.' }
    if (/^(fdisk|sfdisk|cfdisk|parted|gdisk|sgdisk)$/.test(cmd) && !flags.some(f => f === '-l' || f === '--list'))
      ask ??= { act: 'ask', why: 'This can change how your disks are divided up.' }
  }
  return ask
}
