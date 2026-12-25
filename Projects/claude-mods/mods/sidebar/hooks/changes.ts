import type { Change } from '../types'

export type Hunk = { oldStart: number; oldLines: number; newStart: number; newLines: number; lines: string[] }
const clean = (l: string) => l.replace(/[\x00-\x08\x0b-\x1f\x7f]/g, '')

/** Add one edit to the list: newest file first, edits to the same file added up. */
export function mergeChange(list: readonly Change[], path: string, made: { structuredPatch?: Hunk[]; originalFile?: string | null; content?: string }, at: number): Change[] {
  let hunks = made.structuredPatch ?? []
  const isNew = made.originalFile === null && typeof made.content === 'string' && hunks.length === 0
  if (isNew) {
    const lines = made.content!.replace(/\n$/, '').split('\n')
    hunks = [{ oldStart: 0, oldLines: 0, newStart: 1, newLines: lines.length, lines: lines.map(l => `+${l}`) }]
  }
  if (!hunks.length) return [...list]
  const all = hunks.flatMap(h => h.lines)
  const text = hunks.map(h => {
    // Keep a very long hunk readable: cut it, with its counts corrected
    const lines = h.lines.filter(l => !l.startsWith('\\')).slice(0, 80).map(clean)
    const olds = lines.filter(l => !l.startsWith('+')).length, news = lines.filter(l => !l.startsWith('-')).length
    return `@@ -${h.oldStart},${olds} +${h.newStart},${news} @@\n${lines.join('\n')}`
  })
  const before = list.find(c => c.path === path)
  const patches = [...(before?.patch ? before.patch.split(/\n(?=@@ -)/) : []), ...text].slice(-8)
  const change: Change = {
    path, at, isNew: before?.isNew ?? isNew,
    added: (before?.added ?? 0) + all.filter(l => l.startsWith('+')).length,
    removed: (before?.removed ?? 0) + all.filter(l => l.startsWith('-')).length,
    patch: patches.join('\n'),
  }
  return [change, ...list.filter(c => c.path !== path)].slice(0, 60)
}
