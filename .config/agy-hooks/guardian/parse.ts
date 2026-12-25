/** One simple command: its words, with quotes removed. */
export type Part = { words: string[]; piped: boolean; writes: string[] }

/** Drop the text of here-documents: it is data, not commands. */
function dropHeredocs(src: string): string {
  const out: string[] = []
  let end: string | null = null
  for (const line of src.split('\n')) {
    if (end !== null) { if (line.trim() === end) end = null; continue }
    const m = /<<-?\s*(['"]?)([A-Za-z_][\w]*)\1/.exec(line)
    if (m && !line.includes('<<<')) end = m[2]!
    out.push(line)
  }
  return out.join('\n')
}

/** Split a shell line into simple commands. Good enough to explain and to catch accidents; not a full shell. */
export function parse(source: string): Part[] {
  const src = dropHeredocs(source.replace(/\\\n/g, ' '))
  const parts: Part[] = []
  let words: string[] = [], writes: string[] = [], word = '', has = false, piped = false, redirect = false
  const endWord = () => {
    if (has) { if (redirect) writes.push(word); else words.push(word) }
    if (has) redirect = false
    word = ''; has = false
  }
  const endPart = (nextPiped: boolean) => {
    endWord()
    if (words.length || writes.length) parts.push({ words, piped, writes })
    words = []; writes = []; piped = nextPiped; redirect = false
  }
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!, two = src.slice(i, i + 2)
    if (c === "'") { const j = src.indexOf("'", i + 1); const k = j < 0 ? src.length : j; word += src.slice(i + 1, k); has = true; i = k }
    else if (c === '"') {
      has = true; i++
      while (i < src.length && src[i] !== '"') { if (src[i] === '\\' && i + 1 < src.length) i++; word += src[i]; i++ }
    }
    else if (c === '\\') { word += src[++i] ?? ''; has = true }
    else if (c === '#' && !has) { while (i < src.length && src[i] !== '\n') i++; i-- }
    else if (two === '&&' || two === '||') { endPart(false); i++ }
    else if (two === '&>' ) { endWord(); redirect = true; i++; if (src[i + 1] === '>') i++ }
    else if (c === '>' ) {
      if (/^\d$/.test(word)) { word = ''; has = false } else endWord()
      if (src[i + 1] === '>') i++
      if (src[i + 1] === '&') { i++; while (/[\d-]/.test(src[i + 1] ?? '')) i++ } else redirect = true
    }
    else if (c === '|') { endPart(true); if (src[i + 1] === '&') i++ }
    else if (c === ';' || c === '\n' || c === '&') endPart(false)
    else if ((c === '(' || c === ')') && !has) endPart(false)
    else if (c === ')' ) endPart(false)
    else if (/\s/.test(c)) endWord()
    else { word += c; has = true }
  }
  endPart(false)
  return parts
}

const WRAPPERS = new Set(['sudo', 'doas', 'env', 'nohup', 'time', 'command', 'exec', 'nice', 'ionice', 'timeout', 'stdbuf', 'setsid', 'then', 'do', 'else', 'if', 'while', '{', '!'])

/** Peel off sudo, env, timeout and the like. */
export function unwrap(words: string[]): { words: string[]; admin: boolean } {
  let w = [...words], admin = false
  for (;;) {
    const head = (w[0] ?? '').split('/').pop()!
    if (/^[A-Za-z_]\w*=/.test(w[0] ?? '')) { w = w.slice(1); continue }
    if (!WRAPPERS.has(head) || w.length < 2) break
    if (head === 'sudo' || head === 'doas') admin = true
    w = w.slice(1)
    while (w.length && w[0]!.startsWith('-')) w = w.slice(/^-[ugnCk]$/.test(w[0]!) && (head !== 'sudo' || /^-[ugC]$/.test(w[0]!)) ? 2 : 1)
    if (head === 'timeout' && /^\d/.test(w[0] ?? '')) w = w.slice(1)
  }
  if (w[0]) w[0] = w[0].split('/').pop()!
  return { words: w, admin }
}
