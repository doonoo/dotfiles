import type { Changed } from '../types'

/** Read `git status --porcelain -z`. */
export function readStatus(out: string): Changed[] {
  const items = out.split('\0').filter(Boolean), files: Changed[] = []
  for (let i = 0; i < items.length; i++) {
    const mark = items[i]!.slice(0, 2), path = items[i]!.slice(3)
    if (mark[0] === 'R' || mark[0] === 'C') i++   // the old name follows
    files.push({ path, mark: mark.includes('D') ? 'deleted' : mark.includes('A') || mark === '??' ? 'new' : 'changed', picked: false })
  }
  return files
}

const SECRETS: readonly [RegExp, string][] = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
  [/\b(ghp|gho|ghs|ghu)_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}/, 'a GitHub token'],
  [/\bsk-[A-Za-z0-9_-]{20,}/, 'an API key'], [/\bAKIA[0-9A-Z]{16}\b/, 'an AWS key'], [/\bxox[abprs]-[A-Za-z0-9-]{10,}/, 'a Slack token'],
  [/(password|passwd|secret|api_?key|auth_?token|access_?token)["']?\s*[:=]\s*["']?[^\s"'${}()]{8,}/i, 'something that looks like a password or key'],
  [/[A-Za-z0-9._%+-]+@(gmail|outlook|hotmail|yahoo|icloud|proton|protonmail)\.[a-z]+/i, 'a personal email address'],
]

/** Look through the added lines of a diff for things that should not be public. */
export function findSecret(diff: string): string | null {
  for (const line of diff.split('\n')) {
    if (!line.startsWith('+') || line.startsWith('+++')) continue
    for (const [re, what] of SECRETS) if (re.test(line)) return what
  }
  return null
}

/** A commit message from the changed paths: "Update nvim, fish". */
export function message(paths: readonly string[]): string {
  const names = [...new Set(paths.map(p => {
    const s = p.split('/')
    return s[0] === '.config' || s[0] === 'Projects' || s[0] === 'Documents' ? s[1] ?? p : s[0] === '.local' ? s[s.length - 1]! : s[0]!.replace(/^\./, '')
  }))]
  return `Update ${names.slice(0, 4).join(', ')}${names.length > 4 ? ` and ${names.length - 4} more` : ''}`
}
