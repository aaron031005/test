import type { EngineEvent, RunOutput, World } from './types'
import { parse } from './parser'
import { getNode } from './vfs'

/**
 * Objectifs déclaratifs : sérialisables, testables et faciles à écrire dans le contenu des leçons.
 */
export type Objective =
  /** L'élève a lancé cette commande (args = expression régulière testée sur les arguments joints) */
  | { type: 'ran'; cmd: string; args?: string }
  /** Le moteur a émis cet événement ; `where` compare les champs (tableau = « contient », '>N' = nombre supérieur à N) */
  | { type: 'event'; event: EngineEvent['type']; where?: Record<string, string | number | boolean> }
  /** État d'un fichier ou dossier */
  | { type: 'state'; path: string; mode?: number; owner?: string; exists?: boolean }
  /** Identité courante */
  | { type: 'user'; is: string }
  /** Tâches planifiées d'un compte vides ou non */
  | { type: 'cron'; user: string; empty: boolean }
  /** Un processus dont la commande contient ce texte tourne (ou non) */
  | { type: 'process'; command: string; running: boolean }
  /** Le pare-feu bloque cette IP */
  | { type: 'firewall'; denies: string }
  /** Réponse donnée avec `reponse` (tolérante : casse, accents, espaces, guillemets) */
  | { type: 'answer'; accept: string[] }
  | { type: 'all'; of: Objective[] }
  | { type: 'any'; of: Objective[] }
  /** Dans l'ordre */
  | { type: 'seq'; of: Objective[] }

export interface HistoryEntry {
  input: string
  /** Commandes de la ligne (plusieurs si tube) avec leurs arguments */
  commands: { name: string; args: string[] }[]
  events: EngineEvent[]
  /** Monde APRÈS la commande */
  world: World
  error?: boolean
}

export function toHistoryEntry(input: string, outp: RunOutput, wasPrompt = false): HistoryEntry {
  const commands = wasPrompt ? [] : parse(input).segments.map((s) => ({ name: s.name, args: s.args }))
  return {
    input: wasPrompt ? '••••' : input,
    commands,
    events: outp.result.events,
    world: outp.world,
    error: Boolean(outp.result.error),
  }
}

export function normalizeAnswer(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/["'«»“”‘’`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function matchEvent(e: EngineEvent, type: string, where?: Record<string, string | number | boolean>): boolean {
  if (e.type !== type) return false
  if (!where) return true
  const rec = e as unknown as Record<string, unknown>
  return Object.entries(where).every(([k, v]) => {
    const actual = rec[k]
    if (Array.isArray(actual)) return actual.includes(v)
    // « >N » : comparaison numérique (ex. au moins un résultat : '>0')
    if (typeof v === 'string' && /^>\d+$/.test(v) && typeof actual === 'number') return actual > Number(v.slice(1))
    return actual === v
  })
}

function matchWorld(o: Objective, w: World): boolean {
  switch (o.type) {
    case 'state': {
      const n = getNode(w.root, o.path)
      if (o.exists === false) return !n
      if (!n) return false
      if (o.mode !== undefined && n.mode !== o.mode) return false
      if (o.owner !== undefined && n.owner !== o.owner) return false
      return true
    }
    case 'user':
      return w.user === o.is
    case 'cron':
      return ((w.crontabs[o.user]?.length ?? 0) === 0) === o.empty
    case 'process':
      return w.processes.some((p) => p.command.includes(o.command)) === o.running
    case 'firewall':
      return w.firewall.active && w.firewall.denied.includes(o.denies)
    default:
      return false
  }
}

/** Index du premier pas d'historique (≥ from) où l'objectif est atteint, ou -1. */
export function firstIndex(o: Objective, history: readonly HistoryEntry[], from = 0): number {
  switch (o.type) {
    case 'all': {
      let max = from
      for (const c of o.of) {
        const i = firstIndex(c, history, from)
        if (i === -1) return -1
        max = Math.max(max, i)
      }
      return max
    }
    case 'any': {
      const found = o.of.map((c) => firstIndex(c, history, from)).filter((i) => i !== -1)
      return found.length ? Math.min(...found) : -1
    }
    case 'seq': {
      let cursor = from
      for (const c of o.of) {
        const i = firstIndex(c, history, cursor)
        if (i === -1) return -1
        cursor = i
      }
      return cursor
    }
    default:
      break
  }
  for (let i = from; i < history.length; i++) {
    const h = history[i]!
    switch (o.type) {
      case 'ran': {
        const re = o.args ? new RegExp(o.args, 'i') : null
        if (h.commands.some((c) => c.name === o.cmd && (!re || re.test(c.args.join(' '))))) return i
        break
      }
      case 'event':
        if (h.events.some((e) => matchEvent(e, o.event, o.where))) return i
        break
      case 'answer': {
        const accept = o.accept.map(normalizeAnswer)
        if (h.events.some((e) => e.type === 'answer' && accept.includes(normalizeAnswer(e.text)))) return i
        break
      }
      default:
        if (matchWorld(o, h.world)) return i
    }
  }
  return -1
}

export const isDone = (o: Objective, history: readonly HistoryEntry[]) => firstIndex(o, history) !== -1

/** L'élève a-t-il répondu quelque chose (même faux) depuis l'index donné ? Sert au retour « pas encore ». */
export function lastAnswer(history: readonly HistoryEntry[]): string | undefined {
  for (let i = history.length - 1; i >= 0; i--) {
    const e = history[i]!.events.find((x) => x.type === 'answer')
    if (e && e.type === 'answer') return e.text
  }
  return undefined
}

/**
 * Score de méthode (boss) : part des étapes réalisées dans le bon ordre
 * (plus longue sous-suite croissante des index d'accomplissement), de 0 à 1.
 */
export function methodScore(steps: readonly Objective[], history: readonly HistoryEntry[]): { score: number; order: number[] } {
  const order = steps.map((s) => firstIndex(s, history))
  const done = order.filter((i) => i !== -1)
  // plus longue sous-suite croissante (non stricte), en respectant l'ordre attendu des étapes
  const lis: number[] = []
  for (const v of done) {
    let lo = 0
    let hi = lis.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if ((lis[mid] as number) <= v) lo = mid + 1
      else hi = mid
    }
    lis[lo] = v
  }
  return { score: steps.length ? lis.length / steps.length : 1, order }
}
