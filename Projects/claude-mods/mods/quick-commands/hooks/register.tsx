import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Changed } from '../types'
import { findSecret, message, readStatus } from './dots.js'

const filesAtom = atom({ plugin: 'quick-commands', key: 'files' } as const, [] as Changed[], { shape: 'files-1' })
const noteAtom = atom({ plugin: 'quick-commands', key: 'note' } as const, '', { shape: 'note-1' })
const busyAtom = atom({ plugin: 'quick-commands', key: 'busy' } as const, false as boolean, { shape: 'busy-1' })
const PANE = 'dots'

async function git($: EngineInterface, args: string[], timeoutMs = 30000) {
  const home = (await $.env.get('HOME')) ?? ''
  return $.process.run(['git', `--git-dir=${home}/.dotfiles`, `--work-tree=${home}`, ...args], { cwd: home, timeoutMs, env: { GIT_TERMINAL_PROMPT: '0' } })
}

async function reload($: EngineInterface) {
  const ran = await git($, ['status', '--porcelain', '-z', '--untracked-files=no'])
  if (ran.exitCode !== 0) { await update($, noteAtom, () => `Could not read your dotfiles: ${ran.stderr.trim().slice(0, 200)}`); return }
  const before = new Set((await read($, filesAtom)).filter(f => f.picked).map(f => f.path))
  await update($, filesAtom, () => readStatus(ran.stdout).map(f => ({ ...f, picked: before.has(f.path) })))
}

async function save($: EngineInterface) {
  if (await read($, busyAtom)) return
  const paths = (await read($, filesAtom)).filter(f => f.picked).map(f => f.path)
  if (!paths.length) { await update($, noteAtom, () => 'Pick at least one file first.'); return }
  await update($, busyAtom, () => true)
  const say = (text: string) => update($, noteAtom, () => text)
  try {
    const diff = await git($, ['diff', 'HEAD', '--', ...paths])
    if (diff.exitCode !== 0 || diff.isStdoutTruncated) { await say('Could not check these files, so nothing was saved.'); return }
    const secret = findSecret(diff.stdout)
    if (secret) { await say(`Stopped: these changes contain ${secret}, and your dotfiles are public. Nothing was saved.`); return }
    const done = await git($, ['commit', '-m', message(paths), '--', ...paths])
    if (done.exitCode !== 0) { await say(`Saving failed: ${(done.stderr || done.stdout).trim().slice(0, 200)}`); return }
    await say('Saved. Uploading…')
    const sent = await git($, ['push'], 60000)
    await say(sent.exitCode === 0 ? `Saved and uploaded: ${message(paths)}` : `Saved on this computer, but the upload failed: ${sent.stderr.trim().slice(0, 200)}`)
  } catch (error) { await say(`Something went wrong: ${String(error).slice(0, 200)}`) }
  finally { await update($, busyAtom, () => false); await reload($) }
}

const CHEAT = `Your Claude Code extras

  Ctrl+Alt+S     sidebar: chats, live activity, files Claude changed
  /explain       what the last command did, in plain English (or /explain <command>)
  /dots          save your dotfiles to GitHub
  /update-system update Arch in a new window
  /alerts        sound and pop-up when Claude is done: on, quiet, off, test
  /deck          show or hide usage, music and Neovim tips
  /themes        change colors and scenery
  /cheat         this list

Built into Claude Code

  Esc            stop Claude
  Esc Esc        go back to an earlier message
  Shift+Tab      change how much Claude asks before acting
  Ctrl+O         see more detail
  ! command      run a command yourself
  @ file         point Claude at a file
  /clear         start fresh
  /resume        open an old chat
  /usage         your plan limits`

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'dots', description: 'Pick changed dotfiles, then save and upload them', immediate: true })
    await $.command.register({ name: 'update-system', description: 'Update Arch in a new window', immediate: true })
    await $.command.register({ name: 'cheat', description: 'Every shortcut and command you have here', immediate: true })
    return next(e)
  })

  on('command.run', { command: 'cheat' }, () => ({ text: CHEAT }))

  on('command.run', { command: 'update-system' }, async $ => {
    const home = (await $.env.get('HOME')) ?? ''
    await $.process.run(['kitty', '--detach', `${home}/.local/bin/update-system`])
    return { text: 'Opened the updater in a new window. Type your password there when it asks.' }
  })

  on('command.run', { command: 'dots' }, async $ => {
    await update($, noteAtom, () => '')
    await reload($)
    await $.ui.open({ id: PANE, title: 'Dotfiles', focus: true, closeOnEscape: true, backgroundColor: 'transparent' })
    return { text: 'Dotfiles opened.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const [files, note, busy] = [await read($, filesAtom), await read($, noteAtom), await read($, busyAtom)]
    const picked = files.filter(f => f.picked).length
    const flip = (path: string) => () => update($, filesAtom, all => all.map(f => (f.path === path ? { ...f, picked: !f.picked } : f)))
    return (
      <Box flexDirection="column" paddingX={1} gap={1}>
        <Box flexDirection="column">
          <Text bold color="#cba6f7">Save your dotfiles</Text>
          <Text color="#7f849c">Your dotfiles are public on GitHub. Pick files, then save.</Text>
        </Box>
        <Box flexDirection="column">
          {files.length === 0 ? <Text color="#a6e3a1">Nothing to save. Everything is up to date.</Text> : null}
          {files.map(f => (
            <Button key={`f-${f.path}`} plain onPress={flip(f.path)}>
              <Text color={f.picked ? '#a6e3a1' : '#7f849c'}>{f.picked ? '[x] ' : '[ ] '}</Text>
              <Text color="#cdd6f4">{f.path}</Text>
              <Text color="#7f849c">{`  ${f.mark}`}</Text>
            </Button>
          ))}
        </Box>
        {files.length ? (
          <Box flexDirection="row" gap={2}>
            <Button key="save" variant="primary" hotkey="s" onPress={() => save($)}>{busy ? 'Working…' : `Save and upload ${picked} file${picked === 1 ? '' : 's'}`}</Button>
            <Button key="all" plain hotkey="a" onPress={() => update($, filesAtom, all => all.map(f => ({ ...f, picked: picked !== all.length })))}>{picked === files.length ? 'pick none' : 'pick all'}</Button>
          </Box>
        ) : null}
        {note ? <Text color="#f9e2af">{note}</Text> : null}
        <Text color="#7f849c">Brand new files are not listed. Ask Claude to add those. Esc closes.</Text>
      </Box>
    )
  })
}
