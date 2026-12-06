import type { Command } from './helpers'
import { decodeFlags, isFailure, out, readFile, usage } from './helpers'

export const wc: Command = {
  name: 'wc',
  summary: 'compte les lignes (-l), les mots (-w) ou les caractères (-c)',
  usage: 'wc [-l] [-w] [-c] [fichier]   ou   commande | wc -l',
  example: 'grep "Failed" /var/log/auth.log | wc -l',
  run({ world, args, stdin }) {
    const flags = new Set(args.filter((a) => a.startsWith('-')).flatMap((a) => [...a.slice(1)]))
    const files = args.filter((a) => !a.startsWith('-'))
    let lines: string[]
    let label = ''
    if (files.length > 0) {
      const r = readFile('wc', files[0] as string, world)
      if (isFailure(r)) return r
      lines = r.lines
      label = ` ${files[0]}`
    } else if (stdin) lines = stdin
    else return usage(wc, 'wc a besoin d\'un fichier ou du résultat d\'une commande via « | ».')
    const l = lines.length
    const w = lines.join(' ').split(/\s+/).filter(Boolean).length
    const c = lines.reduce((acc, x) => acc + x.length + 1, 0)
    const parts: number[] = []
    if (flags.size === 0) parts.push(l, w, c)
    else {
      if (flags.has('l')) parts.push(l)
      if (flags.has('w')) parts.push(w)
      if (flags.has('c')) parts.push(c)
    }
    return out([parts.join(' ') + label])
  },
  decode: (args, world) =>
    decodeFlags('wc', 'word count : compte. Sans option, affiche lignes, mots et caractères', args, { '-l': 'lines : compte les lignes', '-w': 'words : compte les mots', '-c': 'compte les caractères (simplifié : octets ≈ caractères)' }, world),
}
