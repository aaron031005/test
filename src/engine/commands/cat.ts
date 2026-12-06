import type { EngineEvent, Line } from '../types'
import type { Command } from './helpers'
import { describePath, isFailure, out, readFile, usage } from './helpers'

export const cat: Command = {
  name: 'cat',
  summary: 'affiche le contenu d\'un fichier texte',
  usage: 'cat fichier',
  example: 'cat notes.txt',
  run(ctx) {
    const { world, args, stdin, piped } = ctx
    if (args.length === 0) {
      if (stdin) return out(stdin)
      return usage(cat, 'il manque le nom du fichier à lire.')
    }
    const lines: Line[] = []
    const events: EngineEvent[] = []
    for (const a of args) {
      const r = readFile('cat', a, world)
      if (isFailure(r)) return r
      lines.push(...r.lines.map((text) => ({ text })))
      if (r.lines.length === 0 && !piped) lines.push({ text: '(fichier vide)', tone: 'muted' })
      events.push({ type: 'read', path: r.path })
    }
    return out(lines, events)
  },
  decode: (args, world) => [
    { token: 'cat', explain: 'concatenate : affiche le contenu d\'un ou plusieurs fichiers, sans rien modifier' },
    ...args.map((a) => ({ token: a, explain: describePath(a, world) })),
  ],
}
