import type { Line } from '../types'
import type { Command } from './helpers'
import { describePath, fail, out, pathError } from './helpers'
import { access, baseName, walk } from '../vfs'
import { splitOptions } from '../parser'

/** Joker simple : * = n'importe quelle suite de caractères, ? = un caractère. */
export function globToRegExp(glob: string): RegExp {
  const re = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')
  return new RegExp(`^${re}$`)
}

export const find: Command = {
  name: 'find',
  summary: 'cherche des fichiers par leur NOM, partout dans une arborescence',
  usage: 'find [dossier] [-name "motif"] [-type f|d]',
  example: 'find / -name "*.bak"',
  run({ world, args }) {
    const { values, rest, flags } = splitOptions(args, ['-name', '-type', '-iname'])
    if (flags.size > 0 && rest.length === 0 && !values['-name'] && !values['-iname'])
      return fail('EUSAGE', 'find: option inconnue', {
        cause: 'Dans ce labo, find comprend -name, -iname et -type.',
        next: ['Exemple : `find /home -name "*.txt"`.'],
      })
    if ('-name' in values && !values['-name'])
      return fail('EUSAGE', 'find: il manque le motif après -name', {
        cause: '-name attend un nom ou un motif juste après.',
        next: ['Exemple : `find / -name "secret*"` (mets le motif entre guillemets).'],
      })
    const start = rest[0] ?? '.'
    const res = access(world, start)
    if (!res.ok) return pathError('find', start, res, world)
    const nameRe = values['-name'] ? globToRegExp(values['-name']) : values['-iname'] ? new RegExp(globToRegExp(values['-iname']).source, 'i') : undefined
    const type = values['-type']
    const results: string[] = []
    const denied: string[] = []
    walk(
      world,
      res.path,
      (path, node) => {
        if (nameRe && !nameRe.test(baseName(path))) return
        if (type === 'f' && node.type !== 'file') return
        if (type === 'd' && node.type !== 'dir') return
        results.push(path)
      },
      (path) => denied.push(path),
    )
    const lines: Line[] = results.map((p) => ({ text: p, tone: baseName(p).startsWith('.') ? 'hidden' : undefined }))
    for (const d of denied) lines.push({ text: `find: '${d}': Permission non accordée`, tone: 'warn' })
    if (results.length === 0) lines.push({ text: '(rien trouvé)', tone: 'muted' })
    const out_ = out(lines, [{ type: 'find', path: res.path, name: values['-name'] ?? values['-iname'], results }])
    if (denied.length > 0 && results.length === 0)
      out_.tip = { cause: 'Certains dossiers te sont fermés : find ne peut pas regarder dedans avec ton identité actuelle.', next: ['C\'est normal. Note les dossiers refusés : ils sont peut-être intéressants.'] }
    return out_
  },
  decode: (args, world) => {
    const parts = [{ token: 'find', explain: 'parcourt un dossier et TOUS ses sous-dossiers à la recherche de fichiers (y compris cachés)' }]
    for (let i = 0; i < args.length; i++) {
      const a = args[i] as string
      if (a === '-name' || a === '-iname') {
        const v = args[i + 1] ?? ''
        parts.push({ token: a, explain: `filtre par nom${a === '-iname' ? ' (sans tenir compte des majuscules)' : ''}` })
        if (args[i + 1] !== undefined) {
          parts.push({ token: v, explain: `motif de nom${v.includes('*') ? ' : « * » remplace n\'importe quelle suite de caractères' : ''}` })
          i++
        }
      } else if (a === '-type') {
        const v = args[i + 1]
        parts.push({ token: a, explain: 'filtre par type' })
        if (v !== undefined) {
          parts.push({ token: v, explain: v === 'f' ? 'f = fichiers uniquement' : v === 'd' ? 'd = dossiers uniquement' : 'type inconnu (f ou d)' })
          i++
        }
      } else parts.push({ token: a, explain: `point de départ : ${describePath(a, world)}` })
    }
    return parts
  },
}
