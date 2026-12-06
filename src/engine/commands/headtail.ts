import type { Command } from './helpers'
import { decodeFlags, isFailure, out, readFile, usage } from './helpers'

function make(name: 'head' | 'tail'): Command {
  const cmd: Command = {
    name,
    summary: name === 'head' ? 'affiche le DÉBUT d\'un fichier (10 lignes par défaut)' : 'affiche la FIN d\'un fichier (10 lignes par défaut)',
    usage: `${name} [-n N] [fichier]`,
    example: `${name} -n 5 /var/log/auth.log`,
    run({ world, args, stdin }) {
      let n = 10
      const files: string[] = []
      for (let i = 0; i < args.length; i++) {
        const a = args[i] as string
        if (a === '-n') {
          n = parseInt(args[i + 1] ?? '10', 10)
          i++
        } else if (/^-\d+$/.test(a)) n = parseInt(a.slice(1), 10)
        else files.push(a)
      }
      if (!Number.isFinite(n) || n < 0) return usage(cmd, 'le nombre après -n doit être un entier positif.')
      let lines: string[]
      const events: import('../types').EngineEvent[] = []
      if (files.length > 0) {
        const r = readFile(name, files[0] as string, world)
        if (isFailure(r)) return r
        lines = r.lines
        events.push({ type: 'read', path: r.path })
      } else if (stdin) lines = stdin
      else return usage(cmd, `${name} a besoin d'un fichier ou du résultat d'une commande via « | ».`)
      return out(name === 'head' ? lines.slice(0, n) : lines.slice(Math.max(0, lines.length - n)), events)
    },
    decode: (args, world) =>
      decodeFlags(name, cmd.summary, args, { '-n': 'nombre de lignes à afficher (le chiffre suit)' }, world, (a) => (/^\d+$/.test(a) ? `${a} lignes` : undefined)),
  }
  return cmd
}

export const head = make('head')
export const tail = make('tail')
