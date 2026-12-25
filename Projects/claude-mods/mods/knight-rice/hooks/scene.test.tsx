import { expect, test } from 'claude-code/testing'

import { buildScene, knight } from './scene.js'
import { SCENES, THEMES } from './themes.js'

test('every scene fills the box exactly, at any size', async () => {
  for (const scene of SCENES) for (const [cols, rows] of [[180, 45], [80, 24], [40, 12], [20, 8]] as const) {
    const grid = buildScene({ ...THEMES[0]!, scene }, cols, rows)
    expect(`${scene} ${grid.length} ${[...new Set(grid.map(r => r.reduce((n, run) => n + [...run.text].length, 0)))].join()}`).toBe(`${scene} ${rows} ${cols}`)
  }
})
test('every face is the same size', async () => {
  for (const f of ['watch', 'left', 'right', 'win', 'hurt', 'sleep'] as const) expect(knight(THEMES[0]!, f).map(r => r.length).join()).toBe('16,16,16,16,16,16,16')
})
