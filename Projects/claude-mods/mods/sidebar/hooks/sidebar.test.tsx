import { expect, mock, test } from 'claude-code/testing'

import { mergeChange } from './changes.js'
import { age, describe, firstRows, took } from './describe.js'

const PANE = {
  plugin: 'sidebar', component: 'Pane', requestId: 'sidebar', surface: 'terminal',
  props: { title: 'Sidebar', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

test('a tool call shows with its command and result', async ($, on) => {
  on('tool.call', () => ({ result: {}, text: 'hello from ls' }) as never)
  await $.tool.call({ tool: 'Bash', command: 'ls -la', description: 'List files' })
  const ui = await $.ui.mount(PANE)
  expect((await ui.find({ type: 'Text', text: /List files/ })) !== undefined).toBe(true)
  expect((await ui.find({ type: 'Text', text: /ls -la/ })) !== undefined).toBe(true)
  await ui.unmount()
})

test('a refused call is shown as an error', async ($, on) => {
  on('tool.call', () => ({ deny: 'not allowed here' }))
  await $.tool.call({ tool: 'Bash', command: 'false' })
  const ui = await $.ui.mount(PANE)
  expect((await ui.find({ type: 'Text', text: /not allowed here/ })) !== undefined).toBe(true)
  await ui.unmount()
})

test('words and times read well', async () => {
  expect(describe({ tool: 'mcp__easel__chart', a: 1 }).title).toBe('easel: chart')
  expect(firstRows('a\n\nb\nc', 2, 40).join('|')).toBe('a|b|… 1 more line')
  expect(took(65_000)).toBe('1m 5s')
  expect(age(0, 3 * 3_600_000)).toBe('3h')
})

test('edits to one file add up', async () => {
  const hunk = { oldStart: 1, oldLines: 2, newStart: 1, newLines: 2, lines: [' a', '-b', '+c'] }
  const one = mergeChange([], '/x/a.txt', { structuredPatch: [hunk], originalFile: 'a\nb' }, 1)
  const two = mergeChange(one, '/x/a.txt', { structuredPatch: [hunk], originalFile: 'a\nb' }, 2)
  expect(two.map(c => `${c.added}/${c.removed}/${c.patch.split('@@ -').length - 1}/${c.isNew}`).join()).toBe('2/2/2/false')
  expect(mergeChange([], '/x/n', { content: 'one\ntwo\n', originalFile: null, structuredPatch: [] }, 1)[0]!.patch).toBe('@@ -0,0 +1,2 @@\n+one\n+two')
})

test('the changes view lists an edited file', async ($, on) => {
  mock.store(on)
  on('tool.call', () => ({ result: { originalFile: 'a', structuredPatch: [{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 1, lines: ['-a', '+b'] }] }, text: 'ok' }) as never)
  await $.tool.call({ tool: 'Edit', file_path: '/x/notes.md', old_string: 'a', new_string: 'b' })
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'view-changes' })
  expect((await ui.find({ type: 'Text', text: /notes\.md/ })) !== undefined).toBe(true)
  await ui.press({ key: 'change-/x/notes.md' })
  expect((await ui.find({ type: 'Code' })) !== undefined).toBe(true)
  await ui.unmount()
})
