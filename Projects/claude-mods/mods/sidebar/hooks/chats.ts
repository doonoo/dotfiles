// Reads the list of saved chats (titles, last message, folder, whether it is open now).
// Only the start and end of each file are read, so big chats stay fast.
export const CHATS_PY = String.raw`
import glob, json, os, sys
root = os.path.expanduser('~/.claude')
def text(m):
    c = (m.get('message') or {}).get('content')
    if isinstance(c, list): c = ' '.join(b.get('text', '') for b in c if isinstance(b, dict) and b.get('type') == 'text')
    return ' '.join(c.split()) if isinstance(c, str) else ''
live = {}
for f in glob.glob(root + '/sessions/*.json'):
    try:
        d = json.load(open(f)); pid = d.get('pid')
        if pid and os.path.exists(f'/proc/{pid}'): live[d.get('sessionId')] = pid
    except Exception: pass
rows = []
files = [f for f in glob.glob(root + '/projects/*/*.jsonl') if os.path.getsize(f)]
files.sort(key=os.path.getmtime, reverse=True)
for f in files[:60]:
    size = os.path.getsize(f)
    with open(f, 'rb') as h:
        head = h.read(400_000)
        tail = b''
        if size > 400_000:
            h.seek(max(400_000, size - 1_500_000)); tail = h.read()
    title = custom = first = last = cwd = branch = ''; person = False
    for line in (head + b'\n' + tail).split(b'\n'):
        if not any(k in line for k in (b'-title"', b'"last-prompt"', b'"type":"user"')): continue
        try: d = json.loads(line)
        except Exception: continue
        t = d.get('type')
        if t == 'ai-title': title = d.get('aiTitle') or title
        elif t == 'custom-title': custom = d.get('customTitle') or custom
        elif t == 'last-prompt': last = d.get('lastPrompt') or last
        elif t == 'user' and not d.get('isMeta') and not d.get('isSidechain'):
            cwd = cwd or d.get('cwd') or ''
            s = text(d)
            if s and not s.startswith('<'): person = True; first = first or s
    if not person: continue
    i = os.path.basename(f)[:-6]
    rows.append({'id': i, 'title': (custom or title or first)[:120], 'last': ' '.join(last.split())[:160],
                 'cwd': cwd, 'time': int(os.path.getmtime(f) * 1000), 'mb': round(size / 1e6, 1), 'live': i in live})
    if len(rows) >= 40: break
print(json.dumps(rows))
`
