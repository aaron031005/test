import { createWorld, run, toHistoryEntry, type CmdResult, type HistoryEntry, type World } from '../../src/engine'

export function labo(): World {
  return createWorld({
    hostname: 'test',
    user: 'coco',
    accounts: {
      coco: { password: 'coco-pass-fictif' },
      alice: { password: 'alice-pass-fictif', groups: ['alice', 'equipe'] },
      root: { password: 'root-pass-fictif' },
    },
    fs: {
      '/home/coco/notes.txt': { owner: 'coco', mode: 0o640, content: 'ligne un\nligne deux\nLigne Trois\n' },
      '/home/coco/Secret.txt': { owner: 'coco', mode: 0o600, content: 'code: 1234\n' },
      '/home/coco/.cache/': { owner: 'coco', mode: 0o700 },
      '/home/coco/.cache/x.txt': { owner: 'coco', mode: 0o600, content: 'caché\n' },
      '/home/coco/docs/': { owner: 'coco', mode: 0o755 },
      '/home/coco/docs/a.txt': { owner: 'coco', mode: 0o644, content: 'pomme\npoire\npomme\nkiwi\n' },
      '/home/alice/': { owner: 'alice', mode: 0o750 },
      '/home/alice/prive.txt': { owner: 'alice', mode: 0o600, content: 'privé\n' },
      '/srv/equipe.txt': { owner: 'alice', group: 'equipe', mode: 0o640, content: 'réservé équipe\n' },
      '/var/log/acces.log': {
        owner: 'root',
        mode: 0o644,
        content: 'Failed from 10.0.0.1\nFailed from 10.0.0.2\nOK from 10.0.0.3\nFailed from 10.0.0.1\n',
      },
    },
    processes: [
      { pid: 500, user: 'coco', cpu: 1.0, command: 'editeur' },
      { pid: 600, user: 'alice', cpu: 50, command: 'calcul' },
      { pid: 700, user: 'alice', cpu: 99, command: '/tmp/mineur', intruder: true, respawnBy: 'm1' },
    ],
    crontabs: { alice: [{ id: 'm1', schedule: '* * * * *', command: '/tmp/mineur', malicious: true }] },
  })
}

export interface Played {
  world: World
  history: HistoryEntry[]
  results: CmdResult[]
}

export function play(world: World, lines: string[], allowed?: readonly string[]): Played {
  const history: HistoryEntry[] = []
  const results: CmdResult[] = []
  let w = world
  for (const line of lines) {
    const wasPrompt = Boolean(w.pending)
    const o = run(w, line, { allowed })
    history.push(toHistoryEntry(line, o, wasPrompt))
    results.push(o.result)
    w = o.world
  }
  return { world: w, history, results }
}

/** Exécute une ligne et renvoie le résultat + le nouveau monde */
export function exec(world: World, line: string, allowed?: readonly string[]) {
  return run(world, line, { allowed })
}

export const text = (r: CmdResult) => r.output.map((l) => l.text).join('\n')
