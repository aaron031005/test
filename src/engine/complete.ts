import type { World } from './types'
import { COMMAND_NAMES } from './registry'
import { getNode, can, resolvePath } from './vfs'

export interface Completion {
  /** Ligne complétée (identique si rien à compléter) */
  line: string
  /** Choix possibles quand plusieurs correspondent */
  options: string[]
}

function commonPrefix(list: string[]): string {
  if (list.length === 0) return ''
  let p = list[0] as string
  for (const s of list) while (!s.startsWith(p)) p = p.slice(0, -1)
  return p
}

/** Complétion Tab : nom de commande pour le premier mot, sinon chemin. */
export function complete(world: World, line: string, allowed?: readonly string[]): Completion {
  const lastSpace = line.lastIndexOf(' ')
  const lastPipe = line.lastIndexOf('|')
  const isFirstWord = line.slice(lastPipe + 1).trim().indexOf(' ') === -1 && !line.endsWith(' ')
  const token = line.slice(Math.max(lastSpace, lastPipe) + 1)
  const before = line.slice(0, line.length - token.length)

  if (isFirstWord) {
    const pool = allowed ? COMMAND_NAMES.filter((n) => allowed.includes(n) || n === 'help') : COMMAND_NAMES
    const matches = pool.filter((n) => n.startsWith(token.toLowerCase()))
    if (matches.length === 1) return { line: `${before}${matches[0]} `, options: [] }
    const p = commonPrefix(matches)
    return { line: before + (p.length > token.length ? p : token), options: matches.length > 1 ? matches : [] }
  }

  const slash = token.lastIndexOf('/')
  const dirPart = slash >= 0 ? token.slice(0, slash + 1) : ''
  const prefix = slash >= 0 ? token.slice(slash + 1) : token
  const dirPath = resolvePath(world, dirPart === '' ? '.' : dirPart)
  const dir = getNode(world.root, dirPath)
  if (!dir || dir.type !== 'dir' || !can(world, dir, 'r')) return { line, options: [] }
  const names = Object.keys(dir.children)
    .filter((n) => n.startsWith(prefix) && (prefix.startsWith('.') || !n.startsWith('.')))
    .sort()
  if (names.length === 0) return { line, options: [] }
  if (names.length === 1) {
    const n = names[0] as string
    const isDir = dir.children[n]?.type === 'dir'
    return { line: `${before}${dirPart}${n}${isDir ? '/' : ' '}`, options: [] }
  }
  const p = commonPrefix(names)
  return { line: `${before}${dirPart}${p}`, options: names.map((n) => (dir.children[n]?.type === 'dir' ? `${n}/` : n)) }
}
