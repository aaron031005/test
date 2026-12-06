import type { Command } from './helpers'
import { decodeFlags, isFailure, out, readFile, usage } from './helpers'

export const sort: Command = {
  name: 'sort',
  summary: 'trie des lignes (ordre alphabétique, ou numérique avec -n)',
  usage: 'sort [-r] [-n] [fichier]   ou   commande | sort',
  example: 'cat noms.txt | sort',
  run({ world, args, stdin }) {
    const flags = new Set(args.filter((a) => a.startsWith('-')).flatMap((a) => [...a.slice(1)]))
    const files = args.filter((a) => !a.startsWith('-'))
    let lines: string[]
    if (files.length > 0) {
      const r = readFile('sort', files[0] as string, world)
      if (isFailure(r)) return r
      lines = r.lines
    } else if (stdin) lines = stdin
    else return usage(sort, 'sort a besoin d\'un fichier ou du résultat d\'une commande via « | ».')
    const sorted = [...lines]
    if (flags.has('n')) sorted.sort((a, b) => parseFloat(a.trim()) - parseFloat(b.trim()) || a.localeCompare(b))
    else sorted.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    if (flags.has('r')) sorted.reverse()
    return out(sorted)
  },
  decode: (args, world) =>
    decodeFlags('sort', 'trie les lignes reçues', args, { '-r': 'reverse : ordre inverse (du plus grand au plus petit)', '-n': 'numérique : 10 après 9 (sinon « 10 » passe avant « 9 »)' }, world),
}
