import { expect, test } from 'claude-code/testing'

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
