import type { DirNode, FileNode, FsNode, World } from './types'

/* ---------- Chemins ---------- */

/** Transforme un chemin (relatif, absolu, ~, ., ..) en adresse complète normalisée. */
export function resolvePath(world: World, input: string): string {
  const home = world.accounts[world.user]?.home ?? '/'
  let p = input.trim()
  if (p === '' ) return world.cwd
  if (p === '~') p = home
  else if (p.startsWith('~/')) p = home + p.slice(1)
  const base = p.startsWith('/') ? [] : splitPath(world.cwd)
  for (const part of p.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') base.pop()
    else base.push(part)
  }
  return '/' + base.join('/')
}

export function splitPath(abs: string): string[] {
  return abs.split('/').filter(Boolean)
}

export function parentOf(abs: string): string {
  const parts = splitPath(abs)
  parts.pop()
  return '/' + parts.join('/')
}

export function baseName(abs: string): string {
  const parts = splitPath(abs)
  return parts[parts.length - 1] ?? '/'
}

export function joinPath(dir: string, name: string): string {
  return dir === '/' ? `/${name}` : `${dir}/${name}`
}

/* ---------- Accès aux nœuds ---------- */

export function getNode(root: DirNode, abs: string): FsNode | undefined {
  let node: FsNode = root
  for (const part of splitPath(abs)) {
    if (node.type !== 'dir') return undefined
    const next: FsNode | undefined = node.children[part]
    if (!next) return undefined
    node = next
  }
  return node
}

/* ---------- Droits ---------- */

export type Perm = 'r' | 'w' | 'x'
const BIT: Record<Perm, number> = { r: 4, w: 2, x: 1 }

/** Vrai droit Unix : propriétaire, sinon groupe, sinon « les autres ». root passe partout. */
export function can(world: World, node: FsNode, perm: Perm): boolean {
  const user = world.user
  if (user === 'root') {
    // root lit/écrit tout ; pour x il faut au moins un x quelque part (comme sous Linux)
    if (perm !== 'x' || node.type === 'dir') return true
    return (node.mode & 0o111) !== 0
  }
  const groups = world.accounts[user]?.groups ?? []
  let digit: number
  if (node.owner === user) digit = (node.mode >> 6) & 7
  else if (groups.includes(node.group)) digit = (node.mode >> 3) & 7
  else digit = node.mode & 7
  return (digit & BIT[perm]) !== 0
}

export type AccessResult =
  | { ok: true; node: FsNode; path: string }
  | { ok: false; code: 'ENOENT' | 'EACCES' | 'ENOTDIR'; path: string; at: string }

/**
 * Résout un chemin en vérifiant, comme Linux, qu'on a le droit de « traverser » (x)
 * chaque dossier parent.
 */
export function access(world: World, input: string): AccessResult {
  const path = resolvePath(world, input)
  let node: FsNode = world.root
  let current = '/'
  for (const part of splitPath(path)) {
    if (node.type !== 'dir') return { ok: false, code: 'ENOTDIR', path, at: current }
    if (!can(world, node, 'x')) return { ok: false, code: 'EACCES', path, at: current }
    const next: FsNode | undefined = node.children[part]
    current = joinPath(current, part)
    if (!next) return { ok: false, code: 'ENOENT', path, at: current }
    node = next
  }
  return { ok: true, node, path }
}

/* ---------- Affichage des droits ---------- */

export function modeString(node: FsNode): string {
  const t = node.type === 'dir' ? 'd' : '-'
  let s = ''
  for (const shift of [6, 3, 0]) {
    const d = (node.mode >> shift) & 7
    s += (d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + (d & 1 ? 'x' : '-')
  }
  return t + s
}

export function octal(mode: number): string {
  return mode.toString(8).padStart(3, '0')
}

const WHO = ['le propriétaire', 'le groupe', 'les autres']

export function explainDigit(d: number): string {
  if (d === 0) return 'aucun droit'
  const parts: string[] = []
  if (d & 4) parts.push('lire (4)')
  if (d & 2) parts.push('écrire (2)')
  if (d & 1) parts.push('exécuter / traverser (1)')
  return parts.join(' + ')
}

export function explainMode(mode: number): string[] {
  return [6, 3, 0].map((shift, i) => {
    const d = (mode >> shift) & 7
    return `${d} → ${WHO[i]} : ${explainDigit(d)}`
  })
}

/* ---------- Construction d'un système de fichiers à partir d'une carte plate ---------- */

export interface FsSpecEntry {
  content?: string
  owner?: string
  group?: string
  mode?: number
}

/**
 * Carte plate : la clé est l'adresse complète. Une clé qui finit par « / » est un dossier.
 * Les dossiers intermédiaires sont créés automatiquement (root:root 755).
 *
 *   { '/home/coco/': { owner: 'coco', mode: 0o750 },
 *     '/home/coco/note.txt': { content: 'Bonjour', owner: 'coco', mode: 0o640 } }
 */
export function buildFs(spec: Record<string, FsSpecEntry>): DirNode {
  const root: DirNode = { type: 'dir', name: '/', owner: 'root', group: 'root', mode: 0o755, children: {} }
  const keys = Object.keys(spec).sort((a, b) => splitPath(a).length - splitPath(b).length)
  for (const key of keys) {
    const entry = spec[key] ?? {}
    const isDir = key.endsWith('/')
    const parts = splitPath(key)
    let dir = root
    for (let i = 0; i < parts.length - (isDir ? 0 : 1); i++) {
      const name = parts[i] as string
      let next = dir.children[name]
      if (!next) {
        next = { type: 'dir', name, owner: 'root', group: 'root', mode: 0o755, children: {} }
        dir.children[name] = next
      }
      if (next.type !== 'dir') throw new Error(`buildFs: ${name} n'est pas un dossier (${key})`)
      dir = next
    }
    const owner = entry.owner ?? 'root'
    const group = entry.group ?? owner
    if (isDir) {
      if (key !== '/') {
        dir.owner = owner
        dir.group = group
        dir.mode = entry.mode ?? 0o755
      }
    } else {
      const name = parts[parts.length - 1] as string
      const file: FileNode = { type: 'file', name, owner, group, mode: entry.mode ?? 0o644, content: entry.content ?? '' }
      dir.children[name] = file
    }
  }
  return root
}

/** Parcourt récursivement un dossier (ordre alphabétique). */
export function walk(world: World, start: string, visit: (path: string, node: FsNode) => void, onDenied?: (path: string) => void): void {
  const node = getNode(world.root, start)
  if (!node) return
  visit(start, node)
  if (node.type !== 'dir') return
  if (!can(world, node, 'r') || !can(world, node, 'x')) {
    onDenied?.(start)
    return
  }
  for (const name of Object.keys(node.children).sort()) walk(world, joinPath(start, name), visit, onDenied)
}
