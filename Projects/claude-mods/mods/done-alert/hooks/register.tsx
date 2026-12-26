import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

const startedAtom = atom({ plugin: 'done-alert', key: 'started' } as const, 0, { shape: 'started-1' })
const SOUNDS = '/usr/share/sounds/freedesktop/stereo'
type Mode = 'on' | 'quiet' | 'off'

// Exits 0 when the window you are looking at is the one this Claude runs in.
const LOOKING = `
front=$(hyprctl activewindow -j 2>/dev/null | jq -r '.pid // empty')
[ -n "$front" ] || exit 1
p=$$
while [ "$p" -gt 1 ] 2>/dev/null; do
  [ "$p" = "$front" ] && exit 0
  p=$(awk '/^PPid:/ {print $2}' "/proc/$p/status" 2>/dev/null)
done
exit 1`

const asked = new Set<string>()   // permission questions already announced

async function mode($: EngineInterface): Promise<Mode> {
  const m = await $.store.get('mode')
  return m === 'quiet' || m === 'off' ? m : 'on'
}

/** An empty title plays the sound alone: Claude Code already shows its own pop-up when it needs you. */
async function alert($: EngineInterface, title: string, body: string, sound: string, always = false) {
  try {
    const m = await mode($)
    if (m === 'off' && !always) return
    if (!always && (await $.process.run(['sh', '-c', LOOKING])).exitCode === 0) return
    const folder = (await $.session.cwd()).split('/').pop() || '/'
    if (title) await $.process.run(['notify-focus', '--class', 'claude-code|com\\.anthropic\\.Claude', '--title', folder, '--', '-a', 'Claude Code', '-i', 'utilities-terminal', title, `${body}\nin ${folder}`])
    if (m !== 'quiet') await $.process.run(['pw-play', '--volume', '0.6', `${SOUNDS}/${sound}.oga`])
  } catch { /* an alert must never get in the way */ }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'alerts', description: 'Alerts when Claude finishes or needs you: on, quiet (no sound), off, test', argumentHint: 'on | quiet | off | test', immediate: true })
    return next(e)
  })

  on('command.run', { command: 'alerts' }, async ($, e) => {
    const arg = e.args.trim()
    if (arg === 'test') { void alert($, 'Claude is done', 'This is a test', 'complete', true); return { text: 'Sent a test alert.' } }
    if (arg === 'on' || arg === 'quiet' || arg === 'off') await $.store.set('mode', arg)
    const now = await mode($)
    return { text: `Alerts are ${now === 'quiet' ? 'on, without sound' : now}. They only show when you are looking at another window.\nChange it: /alerts on, /alerts quiet, /alerts off, /alerts test` }
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) await update($, startedAtom, () => Date.now())
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined && e.reason !== 'aborted') {
      const s = Math.round((Date.now() - await read($, startedAtom)) / 1000)
      const time = s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min ${s % 60} s`
      if (e.reason === 'answer') void alert($, 'Claude is done', `Took ${time}`, 'complete')
      else void alert($, 'Claude stopped', 'Something went wrong. Have a look.', 'dialog-error')
    }
    return done
  })

  on('ui.render', { component: 'Ask' }, ($, e, next) => {
    if (!asked.has(e.props.tool_use_id)) {
      asked.add(e.props.tool_use_id)
      void alert($, '', '', 'window-question')
    }
    return next(e)
  })

  on('tool.call', { tool: 'AskUserQuestion' }, ($, e, next) => {
    void alert($, '', '', 'window-question')
    return next(e)
  })
}
