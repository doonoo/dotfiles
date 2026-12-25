const RESERVED = new Set(['tool', 'tool_use_id', 'consent', 'agentId', 'description'])

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s)
const str = (v: unknown) => (typeof v === 'string' ? v : v === undefined ? '' : JSON.stringify(v) ?? '')
const lines = (v: unknown) => (str(v) === '' ? 0 : str(v).split('\n').length)

/** Plain-words title and full detail for one tool call. */
export function describe(call: Record<string, unknown>): { title: string; detail: string } {
  const tool = str(call.tool)
  const about = str(call.description)
  switch (tool) {
    case 'Bash': return { title: about || 'Run a command', detail: '$ ' + clip(str(call.command), 1500) }
    case 'Read': return { title: 'Read a file', detail: str(call.file_path) + (call.offset ? ` from line ${str(call.offset)}` : '') }
    case 'Write': return { title: `Write a file (${lines(call.content)} lines)`, detail: str(call.file_path) }
    case 'Edit': return {
      title: `Edit a file (-${lines(call.old_string)} +${lines(call.new_string)} lines)`,
      detail: str(call.file_path),
    }
    case 'Agent': return { title: `Start an agent: ${about}`, detail: clip(str(call.prompt), 600) }
    case 'Skill': return { title: `Use the skill ${str(call.skill)}`, detail: clip(str(call.args), 300) }
    case 'WebSearch': return { title: 'Search the web', detail: str(call.query) }
    case 'WebFetch': return { title: 'Read a web page', detail: str(call.url) }
    case 'ToolSearch': return { title: 'Look for tools', detail: str(call.query) }
  }
  const rest = Object.entries(call).filter(([k]) => !RESERVED.has(k)).map(([k, v]) => `${k}: ${clip(str(v), 200)}`)
  const mcp = /^mcp__(.+?)__(.+)$/.exec(tool)
  const name = mcp ? `${mcp[1]!.replace(/_/g, ' ')}: ${mcp[2]!.replace(/_/g, ' ')}` : tool
  return { title: about ? `${name}: ${about}` : name, detail: clip(rest.join('\n'), 800) }
}

/** The first rows of a text, with a note of how much was left out. */
export function firstRows(text: string, rows: number, width: number): string[] {
  const all = text.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').replace(/\t/g, '  ').replace(/[\x00-\x08\x0b-\x1f\x7f]/g, '')
    .split('\n').filter(l => l.trim() !== '')
  const shown = all.slice(0, rows).map(l => clip(l, Math.max(8, width)))
  if (all.length > rows) shown.push(`… ${all.length - rows} more line${all.length - rows === 1 ? '' : 's'}`)
  return shown
}

export function age(then: number, now: number): string {
  const m = Math.max(0, Math.floor((now - then) / 60000))
  if (m < 1) return 'now'
  if (m < 60) return `${m}m`
  if (m < 1440) return `${Math.floor(m / 60)}h`
  return `${Math.floor(m / 1440)}d`
}

export function took(ms: number): string {
  if (ms < 1000) return `${Math.max(0, Math.round(ms))}ms`
  const s = ms / 1000
  return s < 60 ? `${s.toFixed(1)}s` : `${Math.floor(s / 60)}m ${Math.floor(s % 60)}s`
}
