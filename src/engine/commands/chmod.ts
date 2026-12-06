import type { Command } from './helpers'
import { describePath, fail, out, pathError } from './helpers'
import { access, explainMode, octal } from '../vfs'

const WHO_BITS: Record<string, number[]> = { u: [6], g: [3], o: [0], a: [6, 3, 0] }
const PERM_BITS: Record<string, number> = { r: 4, w: 2, x: 1 }

/** Applique « 750 » ou « u+x,go-rwx » à un mode. Renvoie null si la forme est invalide. */
export function applyMode(current: number, spec: string): number | null {
  if (/^[0-7]{3,4}$/.test(spec)) return parseInt(spec.slice(-3), 8)
  let mode = current
  for (const clause of spec.split(',')) {
    const m = /^([ugoa]*)([+\-=])([rwx]+)$/.exec(clause)
    if (!m) return null
    const who = (m[1] || 'a').split('').flatMap((w) => WHO_BITS[w] ?? [])
    const bits = m[3]!.split('').reduce((acc, p) => acc | (PERM_BITS[p] ?? 0), 0)
    for (const shift of who) {
      const mask = bits << shift
      if (m[2] === '+') mode |= mask
      else if (m[2] === '-') mode &= ~mask
      else mode = (mode & ~(7 << shift)) | mask
    }
  }
  return mode
}

export const chmod: Command = {
  name: 'chmod',
  summary: 'change les droits d\'un fichier ou dossier (qui peut lire, écrire, exécuter)',
  usage: 'chmod 640 fichier',
  example: 'chmod 600 secret.txt',
  run({ world, args }) {
    const [spec, ...targets] = args
    if (!spec || targets.length === 0)
      return fail('EUSAGE', 'chmod: il manque des éléments', {
        cause: 'chmod attend DEUX choses : les nouveaux droits, puis le fichier.',
        next: ['Forme : `chmod 640 fichier`.', '3 chiffres = propriétaire, groupe, autres. Chaque chiffre = 4 (lire) + 2 (écrire) + 1 (exécuter).'],
      })
    const events: import('../types').EngineEvent[] = []
    for (const t of targets) {
      const res = access(world, t)
      if (!res.ok) return pathError('chmod', t, res, world)
      if (world.user !== 'root' && res.node.owner !== world.user)
        return fail('EPERM', `chmod: modification des droits de '${t}': Opération non permise`, {
          cause: `Seul le propriétaire (${res.node.owner}) ou root peut changer les droits. Tu es « ${world.user} ».`,
          next: [`Vérifie avec \`ls -l\` qui possède ce fichier.`, 'Si la mission le prévoit, deviens le bon compte avec `su`.'],
        })
      const next = applyMode(res.node.mode, spec)
      if (next === null)
        return fail('EUSAGE', `chmod: mode incorrect : « ${spec} »`, {
          cause: 'Les droits s\'écrivent avec 3 chiffres de 0 à 7 (ex. 640), ou en lettres (ex. u+x).',
          next: ['7 = rwx · 6 = rw- · 5 = r-x · 4 = r-- · 0 = ---', 'Exemple : `chmod 600 fichier` = seul le propriétaire lit et écrit.'],
        })
      res.node.mode = next
      events.push({ type: 'chmod', path: res.path, mode: next })
    }
    return out([], events)
  },
  decode(args, world) {
    const [spec, ...targets] = args
    const parts = [{ token: 'chmod', explain: 'change mode : modifie les droits d\'accès' }]
    if (spec) {
      if (/^[0-7]{3,4}$/.test(spec)) {
        const m = parseInt(spec.slice(-3), 8)
        parts.push({ token: spec, explain: `droits en chiffres (${octal(m)}) : ${explainMode(m).join(' ; ')}` })
      } else parts.push({ token: spec, explain: 'droits en lettres : u = propriétaire, g = groupe, o = autres ; + ajoute, - retire ; r lire, w écrire, x exécuter' })
    }
    for (const t of targets) parts.push({ token: t, explain: describePath(t, world) })
    return parts
  },
}
