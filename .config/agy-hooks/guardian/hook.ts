// guardian for Antigravity: blocks commands that destroy things, asks before risky ones.
// Same rules as ~/Projects/claude-mods/mods/guardian (guard.ts + parse.ts copied here — re-copy after changing them there).
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { check } from './guard.ts'

let out: Record<string, unknown> = {}
try {
  const e = JSON.parse(readFileSync(0, 'utf8'))
  const cmd = e?.toolCall?.args?.CommandLine
  if (typeof cmd === 'string') {
    const v = check(cmd, e.cwd || homedir(), homedir())
    if (v) out = { decision: v.act === 'deny' ? 'deny' : 'force_ask', reason: `guardian: ${v.why}` }
  }
} catch { /* a safety net must never get in the way */ }
process.stdout.write(JSON.stringify(out) + '\n')
