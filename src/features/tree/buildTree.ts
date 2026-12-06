import type { HistoryEntry, World, FsNode } from '../../engine'

export interface TreeItem {
  name: string
  path: string
  type: 'file' | 'dir'
  hidden: boolean
  /** Dossier dont tu ne peux pas voir le contenu avec ton identité actuelle */
  locked: boolean
  isCwd: boolean
  /** Dossier sur le chemin entre la racine et l'endroit où tu es */
  onCwdPath: boolean
  children?: TreeItem[]
}

/** Chemins de fichiers cachés que l'élève a déjà « découverts » (ls -a, find, cd, cat…). */
export function revealedPaths(history: readonly HistoryEntry[]): Set<string> {
  const set = new Set<string>()
  for (const h of history) {
    for (const e of h.events) {
      if (e.type === 'list') e.hiddenShown.forEach((p) => set.add(p))
      else if (e.type === 'find') e.results.forEach((p) => set.add(p))
      else if (e.type === 'cd' || e.type === 'read') set.add(e.path)
    }
  }
  return set
}

function isRevealed(path: string, revealed: Set<string>): boolean {
  for (const r of revealed) if (r === path || r.startsWith(path + '/')) return true
  return false
}

/** Droit de lister : r + x pour le compte courant (root voit tout). */
function canList(world: World, node: FsNode): boolean {
  if (world.user === 'root') return true
  const groups = world.accounts[world.user]?.groups ?? []
  const digit = node.owner === world.user ? (node.mode >> 6) & 7 : groups.includes(node.group) ? (node.mode >> 3) & 7 : node.mode & 7
  return (digit & 5) === 5
}

/**
 * Arbre affichable. Les fichiers cachés n'apparaissent qu'une fois découverts :
 * l'arbre enseigne ainsi qu'ils sont invisibles par défaut.
 */
export function buildTree(world: World, revealed: Set<string>): TreeItem {
  const walk = (node: FsNode, path: string, parentOk: boolean): TreeItem => {
    const name = path === '/' ? '/' : node.name
    const item: TreeItem = {
      name,
      path,
      type: node.type,
      hidden: name.startsWith('.'),
      locked: false,
      isCwd: path === world.cwd,
      onCwdPath: path === '/' || world.cwd === path || world.cwd.startsWith(path + '/'),
    }
    if (node.type === 'dir') {
      const ok = parentOk && canList(world, node)
      item.locked = !ok
      if (ok) {
        item.children = Object.keys(node.children)
          .sort((a, b) => a.replace(/^\./, '').localeCompare(b.replace(/^\./, '')))
          .map((n) => ({ n, child: node.children[n]!, p: path === '/' ? `/${n}` : `${path}/${n}` }))
          .filter(({ n, p }) => !n.startsWith('.') || isRevealed(p, revealed))
          .map(({ child, p }) => walk(child, p, ok))
          // dossiers d'abord
          .sort((a, b) => (a.type === b.type ? 0 : a.type === 'dir' ? -1 : 1))
      }
    }
    return item
  }
  return walk(world.root, '/', true)
}
