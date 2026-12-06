import type { CmdResult, DecodePart, ErrorCode, EngineEvent, Line, Tip, World } from '../types'
import { access, baseName, can, getNode, parentOf, resolvePath, walk, type AccessResult } from '../vfs'
import { closest } from '../suggest'

export interface Ctx {
  world: World
  args: string[]
  /** Lignes reçues par un tube (undefined si la commande n'est pas derrière un « | ») */
  stdin?: string[]
  /** Vrai si la sortie part dans un tube vers une autre commande */
  piped?: boolean
  /** Commandes débloquées dans la leçon (toutes si absent) */
  allowed?: readonly string[]
  /** Nom de la commande tel que tapé */
  name: string
}

export type CmdOut = Omit<CmdResult, 'decode' | 'events'> & { events?: EngineEvent[] }

export interface Command {
  name: string
  /** Résumé d'une ligne, en français */
  summary: string
  usage: string
  example: string
  /** Commande inventée pour le jeu : n'existe pas sur un vrai système */
  gameOnly?: boolean
  run(ctx: Ctx): CmdOut
  decode(args: string[], world: World): DecodePart[]
}

/* ---------- Résultats ---------- */

export const out = (lines: (string | Line)[], events: EngineEvent[] = []): CmdOut => ({
  output: lines.map((l) => (typeof l === 'string' ? { text: l } : l)),
  events,
})

export function fail(code: ErrorCode, error: string, tip: Tip, extra: Partial<CmdOut> = {}): CmdOut {
  return { output: [], error, errorCode: code, tip, ...extra, events: [...(extra.events ?? []), { type: 'error', code }] }
}

/* ---------- Décodage pédagogique ---------- */

export function describePath(arg: string, world: World): string {
  const home = world.accounts[world.user]?.home ?? '/'
  const full = resolvePath(world, arg)
  if (arg === '/') return 'la racine « / » : le tout premier dossier, celui qui contient tous les autres'
  if (arg === '~') return `« ~ » = ton dossier personnel (${home})`
  if (arg === '..') return `« .. » = le dossier parent, un cran au-dessus (ici ${full})`
  if (arg === '.') return `« . » = le dossier où tu es (${world.cwd})`
  if (arg.startsWith('~/')) return `« ~ » = ton dossier personnel, donc adresse complète : ${full}`
  if (arg.startsWith('/')) return 'adresse complète (commence par /) : part de la racine, marche d\'où que tu sois'
  const hidden = baseName(full).startsWith('.') ? ' Le point au début = fichier caché.' : ''
  return `chemin relatif : part du dossier où tu es (${world.cwd}) → ${full}.${hidden}`
}

export function decodeFlags(
  name: string,
  summary: string,
  args: string[],
  flagHelp: Record<string, string>,
  world: World,
  argHelp?: (arg: string, index: number) => string | undefined,
): DecodePart[] {
  const parts: DecodePart[] = [{ token: name, explain: summary }]
  let positional = 0
  for (const a of args) {
    if (a.startsWith('-') && a.length > 1 && !/^-\d+$/.test(a) && !(a in flagHelp)) {
      const letters = [...a.slice(1)].map((ch) => flagHelp[`-${ch}`] ?? `option -${ch} inconnue ici`)
      parts.push({ token: a, explain: letters.join(' · ') })
    } else if (a in flagHelp) {
      parts.push({ token: a, explain: flagHelp[a] as string })
    } else {
      parts.push({ token: a, explain: argHelp?.(a, positional) ?? describePath(a, world) })
      positional++
    }
  }
  return parts
}

/* ---------- Erreurs de chemin expliquées ---------- */

const NOENT = 'Aucun fichier ou dossier de ce type'

/** Cherche un fichier non caché portant le même nom ailleurs, pour aider l'élève perdu. */
function findElsewhere(world: World, name: string): string | undefined {
  let found: string | undefined
  walk(world, '/', (path) => {
    if (found) return
    if (baseName(path) === name && !path.split('/').some((p) => p.startsWith('.'))) found = path
  })
  return found
}

export function pathError(cmd: string, input: string, res: Extract<AccessResult, { ok: false }>, world: World): CmdOut {
  const relative = !input.startsWith('/') && !input.startsWith('~')
  if (res.code === 'EACCES') {
    return fail('EACCES', `${cmd}: ${input}: Permission non accordée`, {
      cause: `Tu es « ${world.user} » et tu n'as pas le droit de traverser le dossier ${res.at}. Ce n'est pas une erreur de frappe : c'est une protection.`,
      next: [
        `Regarde les droits avec \`ls -l ${parentOf(res.at)}\` (les 3 dernières lettres = les droits des « autres »).`,
        'Demande-toi : qui a le droit ? Le propriétaire ? Un groupe ?',
      ],
    })
  }
  if (res.code === 'ENOTDIR') {
    return fail('ENOTDIR', `${cmd}: ${input}: N'est pas un dossier`, {
      cause: `${res.at} est un fichier, pas un dossier : on ne peut pas aller « dedans ».`,
      next: [`Pour lire un fichier : \`cat ${res.at}\`.`, 'Pour voir ce qui est un dossier : `ls -l` (les dossiers commencent par « d »).'],
    })
  }
  // ENOENT : on cherche une piste
  const parentPath = parentOf(res.at)
  const parent = getNode(world.root, parentPath)
  let suggestion: string | undefined
  const wanted = baseName(res.at)
  if (parent?.type === 'dir') {
    const names = Object.keys(parent.children).filter((n) => !n.startsWith('.') || wanted.startsWith('.'))
    const near = closest(wanted, names)
    if (near) suggestion = input.replace(new RegExp(`${escapeRe(wanted)}(?!.*${escapeRe(wanted)})`), near)
  }
  const next: string[] = []
  if (suggestion) {
    if (suggestion.toLowerCase() === input.toLowerCase())
      next.push(`Attention aux majuscules : Linux fait la différence entre « ${wanted} » et « ${baseName(resolvePath(world, suggestion))} ». Tu voulais dire \`${cmd} ${suggestion}\` ?`)
    else next.push(`Tu voulais dire \`${cmd} ${suggestion}\` ?`)
  }
  if (relative) {
    next.push(`Tu es dans ${world.cwd}. Un chemin relatif est cherché à partir d'ici. Tape \`pwd\` pour vérifier où tu es.`)
    next.push(`Tape \`ls\` pour voir ce qu'il y a ici${parentPath !== world.cwd ? `, ou \`ls ${parentPath}\`` : ''}.`)
    next.push(
      suggestion
        ? `Ou utilise l'adresse complète, qui marche de partout : \`${cmd} ${resolvePath(world, suggestion)}\`.`
        : 'Si c\'est ailleurs, utilise son adresse complète (elle commence par /) : elle marche de partout.',
    )
  } else {
    next.push(`Vérifie chaque morceau de l'adresse : \`ls ${parentPath}\` montre ce qui existe vraiment dans ${parentPath}.`)
  }
  const elsewhere = findElsewhere(world, wanted)
  if (elsewhere && elsewhere !== res.path) next.push(`Piste : il existe un « ${wanted} » ici : ${elsewhere}`)
  const tip: Tip = {
    cause: `« ${input} » n'existe pas${relative ? ` à partir de ${world.cwd}` : ''}. Souvent : faute de frappe, mauvais dossier, ou fichier caché (nom qui commence par un point).`,
    next,
  }
  return fail('ENOENT', `${cmd}: ${input}: ${NOENT}`, tip, suggestion ? { suggestion: `${cmd} ${suggestion}` } : {})
}

export function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function usage(cmd: Command, why: string): CmdOut {
  return fail('EUSAGE', `${cmd.name}: ${why}`, {
    cause: why,
    next: [`Forme attendue : \`${cmd.usage}\``, `Exemple : \`${cmd.example}\``],
  })
}

/** Lit les lignes d'un fichier (avec contrôle des droits) ou renvoie une erreur expliquée. */
export function readFile(cmd: string, input: string, world: World): { lines: string[]; path: string } | CmdOut {
  const res = access(world, input)
  if (!res.ok) return pathError(cmd, input, res, world)
  if (res.node.type === 'dir')
    return fail('EISDIR', `${cmd}: ${input}: est un dossier`, {
      cause: `« ${input} » est un dossier : il contient des fichiers, on ne le « lit » pas.`,
      next: [`Pour voir ce qu'il contient : \`ls ${input}\`.`, `Pour y entrer : \`cd ${input}\`.`],
    })
  if (!can(world, res.node, 'r')) return permDenied(cmd, input, res.path, world)
  return { lines: splitLines(res.node.content), path: res.path }
}

export function permDenied(cmd: string, input: string, path: string, world: World): CmdOut {
  return fail('EACCES', `${cmd}: ${input}: Permission non accordée`, {
    cause: `Tu es « ${world.user} » et les droits de ce fichier ne t'autorisent pas cette action. C'est une protection, pas une faute de frappe.`,
    next: [
      `Regarde qui a le droit : \`ls -l ${parentOf(path)}\` (propriétaire, groupe, puis droits).`,
      'Si la mission le prévoit, change d\'identité avec `su` (il faudra le mot de passe).',
    ],
  })
}

export function splitLines(content: string): string[] {
  if (content === '') return []
  return content.replace(/\n$/, '').split('\n')
}

export const isFailure = (x: unknown): x is CmdOut => typeof x === 'object' && x !== null && 'output' in x

