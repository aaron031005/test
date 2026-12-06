import { getNode, type World } from '../../engine'
import type { ScenarioObjective } from '../../content/types'

export interface LostInfo {
  cwd: string
  user: string
  isRoot: boolean
  /** Contenu visible du dossier courant (sans les cachés), ou null si interdit */
  here: { name: string; dir: boolean }[] | null
  home: string
  /** Le « pourquoi » n'est PAS inclus : il révèle souvent la réponse. */
  objective?: { goal: string; idea: string }
}

/** Résumé « Je suis perdu » : où je suis, qui je suis, ce qu'il y a ici, l'objectif en clair. */
export function lostInfo(world: World, objective?: ScenarioObjective): LostInfo {
  const node = getNode(world.root, world.cwd)
  let here: LostInfo['here'] = null
  if (node?.type === 'dir') {
    const groups = world.accounts[world.user]?.groups ?? []
    const digit = world.user === 'root' ? 7 : node.owner === world.user ? (node.mode >> 6) & 7 : groups.includes(node.group) ? (node.mode >> 3) & 7 : node.mode & 7
    if (digit & 4)
      here = Object.values(node.children)
        .filter((c) => !c.name.startsWith('.'))
        .map((c) => ({ name: c.name, dir: c.type === 'dir' }))
        .sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name))
  }
  return {
    cwd: world.cwd,
    user: world.user,
    isRoot: world.user === 'root',
    here,
    home: world.accounts[world.user]?.home ?? '/',
    objective: objective ? { goal: objective.goal, idea: objective.hints[0] } : undefined,
  }
}
