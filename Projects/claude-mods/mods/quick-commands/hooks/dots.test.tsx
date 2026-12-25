import { expect, mock, test } from 'claude-code/testing'

import { findSecret, message, readStatus } from './dots.js'

test('reads the changed files', async () => {
  expect(readStatus(' M .bashrc\0R  new name\0old name\0 D gone\0').map(f => `${f.path}:${f.mark}`).join()).toBe('.bashrc:changed,new name:changed,gone:deleted')
})
test('spots secrets in added lines only', async () => {
  expect(findSecret('+token = "ghp_' + 'a'.repeat(30) + '"')).toBe('a GitHub token')
  expect(findSecret('+mail me@gmail.com')).toBe('a personal email address')
  expect(findSecret('+password=hunter2hunter2')).toBe('something that looks like a password or key')
  expect(findSecret('-password=hunter2hunter2\n+set -g fish_greeting\n+18385494+x@users.noreply.github.com')).toBe(null)
})
test('writes a short message', async () => {
  expect(message(['.config/nvim/init.lua', '.config/nvim/x.lua', '.bashrc', '.local/bin/ocr'])).toBe('Update nvim, bashrc, ocr')
})

const PANE = {
  plugin: 'quick-commands', component: 'Pane', requestId: 'dots', surface: 'terminal',
  props: { title: 'Dotfiles', isFocused: true, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

for (const [name, added, commits] of [['saves only the picked file', '+set x 1', 1], ['refuses to save a secret', '+token=ghp_' + 'a'.repeat(30), 0]] as const)
  test(`/dots ${name}`, async ($, on) => {
    const ran: string[][] = []
    mock.env(on, { HOME: '/home/me' })
    on('ui.open', () => ({ value: { isPlaced: true } }) as never)
    on('process.run', (_$, e) => {
      const argv = [...(e as unknown as { argv: readonly string[] }).argv].slice(3)
      ran.push(argv)
      const stdout = argv[0] === 'status' ? ' M .bashrc\0 M .config/kitty/kitty.conf\0' : argv[0] === 'diff' ? added : ''
      return { value: { exitCode: 0, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } } as never
    })
    await $.command.run({ command: 'dots', args: '' } as never)
    const ui = await $.ui.mount(PANE)
    await ui.press({ key: 'f-.bashrc' })
    await ui.press({ key: 'save' })
    const saved = ran.filter(a => a[0] === 'commit')
    expect(saved.length).toBe(commits)
    expect(ran.filter(a => a[0] === 'push').length).toBe(commits)
    if (commits) expect(saved[0]!.join(' ')).toBe('commit -m Update bashrc -- .bashrc')
    await ui.unmount()
  })
