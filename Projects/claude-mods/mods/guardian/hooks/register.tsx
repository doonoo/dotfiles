import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { explain, explainTool, worst, type Line, type Risk } from './explain.js'
import { check } from './guard.js'

const lastAtom = atom({ plugin: 'guardian', key: 'last' } as const, '', { shape: 'last-1' })

const COLOR: Record<Risk, string> = { safe: '#a6e3a1', changes: '#f9e2af', careful: '#f38ba8' }
const LABEL: Record<Risk, string> = {
  safe: 'Only looks, changes nothing',
  changes: 'Changes something, usually fine if you asked for it',
  careful: 'Be careful: read this one before saying yes',
}
const MARK: Record<Risk, string> = { safe: '✓', changes: '●', careful: '▲' }

const asText = (lines: Line[]) => [LABEL[worst(lines)], ...lines.map(l => `${MARK[l.risk]} ${l.cmd}: ${l.text}`)].join('\n')

const PANE = 'plain-english'
type Asking = { id: string; lines: Line[]; why: string; risk: Risk; docked: boolean }
let asking: Asking | null = null   // the permission question on screen

async function putAway($: EngineInterface) {
  asking = null
  await $.ui.close({ id: PANE }).catch(() => {})
}

/** Where the command would run. Unknown means home, the strictest answer. */
async function judge($: EngineInterface, command: string) {
  const home = (await $.env.get('HOME').catch(() => undefined)) || '/home/me'
  const cwd = await $.session.cwd().catch(() => home)
  return check(command, cwd, home)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'explain', description: "Explain Claude's last command, or one you type, in plain English", argumentHint: '[command]', immediate: true })
    return next(e)
  })

  on('command.run', { command: 'explain' }, async ($, e) => {
    const command = e.args.trim() || await read($, lastAtom)
    if (!command) return { text: 'Claude has not run a command yet. You can also type one: /explain ls -la' }
    const verdict = await judge($, command)
    const shown = command.length > 300 ? command.slice(0, 299) + '…' : command
    return { text: `${shown}\n\n${verdict ? `STOP: ${verdict.why}\n` : ''}${asText(explain(command))}` }
  })

  // ── Safety guard: only ever makes a decision stricter ────────────────
  on('tool.check', { tool: 'Bash' }, async ($, e, next) => {
    const command = (e.input as { command?: unknown } | null)?.command
    const verdict = typeof command === 'string' ? await judge($, command) : null
    if (verdict?.act === 'deny') {
      if (e.tool_use_id) $.ui.toast(`Guardian blocked a command. ${verdict.why}`)
      return { decision: 'deny', reason: `Blocked by the user's guardian mod. ${verdict.why} Do not work around this; tell the user what you wanted to do, and they can run it themselves.` }
    }
    const decided = await next(e)
    return verdict && decided.decision !== 'deny' ? { decision: 'ask', reason: verdict.why } : decided
  }).catch(async ($, e, next) => {   // if the check itself breaks, ask the person instead of letting it through
    const decided = await next(e)
    return decided.decision === 'deny' ? decided : { decision: 'ask', reason: 'The guardian mod could not check this command.' }
  })

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    await update($, lastAtom, () => e.command)
    return next(e)
  })

  // ── Plain English for every permission question ──────────────────────
  // In a side panel while the question is open; as a box above it where no panel fits.
  on('ui.render', { component: 'Ask' }, async ($, e, next) => {
    const input = (e.props.input ?? {}) as Record<string, unknown>
    const one = explainTool(e.props.tool, input)
    const lines = typeof input.command === 'string' ? explain(input.command) : one ? [one] : []
    const id = e.props.tool_use_id
    if (lines.length && asking?.id !== id) {
      const verdict = typeof input.command === 'string' ? await judge($, input.command) : null
      asking = { id, lines, why: verdict?.why ?? '', risk: verdict ? 'careful' : worst(lines), docked: false }
      const { isPlaced } = await $.ui.open({ id: PANE, title: 'In plain English', backgroundColor: 'transparent' })
      if (asking?.id === id) asking.docked = isPlaced
      $.ui.invalidate('ui.render')
    }
    const engine = await next(e)
    if (!asking || asking.id !== id || asking.docked) return engine
    const { Box, Text } = $.ui.resolve(e)
    const { risk, why } = asking
    return (
      <Box flexDirection="column">
        <Box flexDirection="column" borderStyle="round" borderColor={COLOR[risk]} paddingX={1}>
          <Text bold color={COLOR[risk]}>{`${MARK[risk]} In plain English: ${LABEL[risk]}`}</Text>
          {why ? <Text color={COLOR.careful}>{why}</Text> : null}
          {lines.slice(0, 6).map(l => <Text><Text color={COLOR[l.risk]}>{`${MARK[l.risk]} `}</Text><Text bold>{l.cmd}</Text>{` ${l.text}`}</Text>)}
        </Box>
        {engine}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    if (!asking) return <Text dimColor>Nothing is waiting for you.</Text>
    const { risk, why, lines } = asking
    return (
      <Box flexDirection="column" paddingX={1} gap={1}>
        <Text bold color="#cba6f7">Claude wants to do this</Text>
        <Box flexDirection="column" borderStyle="round" borderColor={COLOR[risk]} paddingX={1}>
          <Text bold color={COLOR[risk]}>{`${MARK[risk]} ${LABEL[risk]}`}</Text>
          {why ? <Text color={COLOR.careful}>{why}</Text> : null}
        </Box>
        <Box flexDirection="column">
          {lines.slice(0, 20).map(l => <Text><Text color={COLOR[l.risk]}>{`${MARK[l.risk]} `}</Text><Text bold>{l.cmd}</Text>{` ${l.text}`}</Text>)}
          {lines.length > 20 ? <Text dimColor>{`and ${lines.length - 20} more steps`}</Text> : null}
        </Box>
        <Text color="#7f849c">✓ only looks   ● changes something   ▲ be careful</Text>
        <Text color="#7f849c">Not sure? Choose No and ask Claude why it needs this.</Text>
      </Box>
    )
  })

  // The question is answered and the call is over: put the panel away
  on('tool.call', async ($, e, next) => {
    try { return await next(e) } finally { if (asking && asking.id === e.tool_use_id) await putAway($) }
  })
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined && asking) await putAway($)
    return next(e)
  })
}
