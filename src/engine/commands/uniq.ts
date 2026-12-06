import type { Command } from './helpers'
import { decodeFlags, isFailure, out, readFile, usage } from './helpers'

export const uniq: Command = {
  name: 'uniq',
  summary: 'fusionne les lignes identiques QUI SE SUIVENT (d\'où sort avant)',
  usage: 'uniq [-c] [fichier]   ou   commande | sort | uniq -c',
  example: 'grep -o "from [0-9.]*" /var/log/auth.log | sort | uniq -c',
  run({ world, args, stdin }) {
    const count = args.some((a) => a.startsWith('-') && a.includes('c'))
    const files = args.filter((a) => !a.startsWith('-'))
    let lines: string[]
    if (files.length > 0) {
      const r = readFile('uniq', files[0] as string, world)
      if (isFailure(r)) return r
      lines = r.lines
    } else if (stdin) lines = stdin
    else return usage(uniq, 'uniq a besoin d\'un fichier ou du résultat d\'une commande via « | ».')
    const res: { line: string; n: number }[] = []
    for (const l of lines) {
      const last = res[res.length - 1]
      if (last && last.line === l) last.n++
      else res.push({ line: l, n: 1 })
    }
    const result = out(res.map(({ line, n }) => (count ? `${String(n).padStart(7)} ${line}` : line)))
    const sortedInput = [...lines].sort()
    if (lines.join('\n') !== sortedInput.join('\n') && new Set(lines).size < lines.length && res.length !== new Set(lines).size)
      result.tip = {
        cause: 'Des lignes identiques ne se suivaient pas : uniq ne les a donc pas regroupées.',
        next: ['Trie d\'abord : `… | sort | uniq -c`.'],
      }
    return result
  },
  decode: (args, world) =>
    decodeFlags('uniq', 'fusionne les lignes identiques consécutives (il faut trier avant avec sort)', args, { '-c': 'count : écrit devant chaque ligne combien de fois elle apparaît' }, world),
}
