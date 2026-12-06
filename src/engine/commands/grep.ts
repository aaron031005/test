import type { EngineEvent, Line } from '../types'
import type { Command } from './helpers'
import { decodeFlags, escapeRe, fail, isFailure, out, pathError, readFile, splitLines, usage } from './helpers'
import { access, can, walk } from '../vfs'

const FLAGS: Record<string, string> = {
  '-r': 'récursif : cherche dans le dossier ET tous ses sous-dossiers',
  '-i': 'ignore la différence majuscules / minuscules',
  '-n': 'affiche le numéro de ligne devant chaque résultat',
  '-v': 'inverse : garde les lignes qui NE contiennent PAS le motif',
  '-c': 'compte les lignes trouvées au lieu de les afficher',
  '-o': 'n\'affiche que le morceau qui correspond au motif, pas la ligne entière',
}

function makeMatcher(pattern: string, ignoreCase: boolean): RegExp {
  // Motifs simplifiés : on accepte les expressions régulières courantes ( . * [0-9] ^ $ ),
  // et on retombe sur une recherche littérale si le motif est invalide.
  const flags = ignoreCase ? 'gi' : 'g'
  try {
    return new RegExp(pattern, flags)
  } catch {
    return new RegExp(escapeRe(pattern), flags)
  }
}

export const grep: Command = {
  name: 'grep',
  summary: 'cherche les lignes qui contiennent un motif (un mot, une IP…)',
  usage: 'grep [-r] [-i] [-n] [-v] [-c] [-o] motif [fichier ou dossier]',
  example: 'grep "Failed" /var/log/auth.log',
  run({ world, args, stdin }) {
    const flags = new Set<string>()
    const rest: string[] = []
    for (const a of args) {
      if (a.startsWith('-') && a.length > 1 && rest.length === 0) {
        for (const ch of a.slice(1)) {
          if (ch === 'R') flags.add('r')
          else if (!'rinvco'.includes(ch))
            return fail('EUSAGE', `grep: option invalide -- '${ch}'`, {
              cause: `L'option « -${ch} » n'existe pas dans ce labo.`,
              next: ['Options disponibles : -r -i -n -v -c -o.'],
            })
          else flags.add(ch)
        }
      } else rest.push(a)
    }
    const [pattern, ...targets] = rest
    if (pattern === undefined || pattern === '') return usage(grep, 'il manque le motif à chercher.')
    const re = makeMatcher(pattern, flags.has('i'))
    const recursive = flags.has('r')
    const fromPipe = targets.length === 0 && stdin !== undefined
    if (targets.length === 0 && !fromPipe) {
      if (recursive) targets.push('.')
      else
        return fail('ENOSTDIN', `grep: dans quoi chercher « ${pattern} » ?`, {
          cause: 'grep a besoin d\'un endroit où chercher : un fichier, un dossier (avec -r), ou le résultat d\'une autre commande via « | ».',
          next: [`Dans un fichier : \`grep ${pattern} fichier.txt\`.`, `Dans tout un dossier : \`grep -r ${pattern} /dossier\`.`, `Après une commande : \`cat fichier | grep ${pattern}\`.`],
        })
    }
    const sources: { label?: string; lines: string[] }[] = []
    if (fromPipe) sources.push({ lines: stdin ?? [] })
    for (const t of targets) {
      const res = access(world, t)
      if (!res.ok) return pathError('grep', t, res, world)
      if (res.node.type === 'dir') {
        if (!recursive)
          return fail('EISDIR', `grep: ${t}: est un dossier`, {
            cause: `Pour chercher dans un dossier entier, il faut l'option -r (récursif).`,
            next: [`Essaie : \`grep -r ${pattern} ${t}\`.`],
          })
        walk(world, res.path, (path, node) => {
          if (node.type === 'file' && can(world, node, 'r')) sources.push({ label: path, lines: splitLines(node.content) })
        })
      } else {
        const r = readFile('grep', t, world)
        if (isFailure(r)) return r
        sources.push({ label: targets.length > 1 || recursive ? r.path : undefined, lines: r.lines })
      }
    }
    const lines: Line[] = []
    let total = 0
    for (const src of sources) {
      let count = 0
      src.lines.forEach((line, i) => {
        re.lastIndex = 0
        const hit = re.test(line)
        if (hit === flags.has('v')) return
        count++
        if (flags.has('c')) return
        const prefix = `${src.label ? `${src.label}:` : ''}${flags.has('n') ? `${i + 1}:` : ''}`
        if (flags.has('o') && !flags.has('v')) {
          re.lastIndex = 0
          for (const m of line.matchAll(re)) if (m[0]) lines.push({ text: prefix + m[0] })
        } else lines.push({ text: prefix + line })
      })
      if (flags.has('c')) lines.push({ text: `${src.label ? `${src.label}:` : ''}${count}` })
      total += count
    }
    const events: EngineEvent[] = [{ type: 'grep', pattern, recursive, matches: total, fromPipe }]
    if (total === 0 && !flags.has('c')) {
      return {
        output: [{ text: '(aucune ligne trouvée)', tone: 'muted' }],
        events,
        tip: {
          cause: `Aucune ligne ne contient « ${pattern} ». Ce n'est pas forcément une erreur : parfois la réponse est « rien ».`,
          next: [
            flags.has('i') ? 'Vérifie l\'orthographe du motif.' : 'grep fait la différence majuscules/minuscules : essaie avec -i.',
            recursive ? 'Vérifie que le dossier est le bon.' : 'Le motif est peut-être dans un autre fichier : essaie `grep -r motif /dossier`.',
          ],
        },
      }
    }
    return out(lines, events)
  },
  decode: (args, world) => {
    let seenPattern = false
    return decodeFlags('grep', 'cherche un motif ligne par ligne et affiche les lignes qui le contiennent', args, FLAGS, world, (a) => {
      if (!seenPattern) {
        seenPattern = true
        return `le motif cherché : « ${a} »${/[.*[\]^$]/.test(a) ? ' (contient des caractères spéciaux : . = n\'importe quel caractère, * = répété, [0-9] = un chiffre)' : ''}`
      }
      return undefined
    })
  },
}
