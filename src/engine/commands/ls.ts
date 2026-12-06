import type { Line } from '../types'
import type { Command } from './helpers'
import { decodeFlags, fail, out, pathError, permDenied } from './helpers'
import { access, can, joinPath, modeString } from '../vfs'

const FLAGS: Record<string, string> = {
  '-a': 'all : montre aussi les fichiers cachés (ceux dont le nom commence par un point)',
  '-l': 'long : une ligne par élément avec droits, propriétaire, groupe et taille',
  '-h': 'tailles lisibles (simplifié ici : sans effet)',
}

export const ls: Command = {
  name: 'ls',
  summary: 'liste le contenu d\'un dossier',
  usage: 'ls [-a] [-l] [dossier]',
  example: 'ls -la /home',
  run({ world, args }) {
    const flags = new Set<string>()
    const targets: string[] = []
    for (const a of args) {
      if (a.startsWith('-') && a.length > 1) {
        for (const ch of a.slice(1)) {
          if (!'alh'.includes(ch))
            return fail('EUSAGE', `ls: option invalide -- '${ch}'`, {
              cause: `L'option « -${ch} » n'existe pas dans ce labo.`,
              next: ['Options disponibles : `-a` (cachés) et `-l` (détails). On peut les coller : `ls -la`.'],
            })
          flags.add(ch)
        }
      } else targets.push(a)
    }
    const all = flags.has('a')
    const long = flags.has('l')
    if (targets.length === 0) targets.push('.')
    const lines: Line[] = []
    const events: import('../types').EngineEvent[] = []
    for (const t of targets) {
      const res = access(world, t)
      if (!res.ok) return pathError('ls', t, res, world)
      const node = res.node
      if (targets.length > 1) lines.push({ text: `${t}:`, tone: 'muted' })
      if (node.type === 'file') {
        lines.push(long ? longLine(node) : { text: node.name, tone: toneOf(node) })
        continue
      }
      if (!can(world, node, 'r')) return permDenied('ls', t, res.path, world)
      const names = Object.keys(node.children).sort((a, b) => a.replace(/^\./, '').localeCompare(b.replace(/^\./, '')))
      const shown = names.filter((n) => all || !n.startsWith('.'))
      const hiddenShown = all ? names.filter((n) => n.startsWith('.')).map((n) => joinPath(res.path, n)) : []
      const entries = all ? ['.', '..', ...shown] : shown
      if (long) lines.push({ text: `total ${shown.length}`, tone: 'muted' })
      for (const n of entries) {
        if (n === '.' || n === '..') {
          lines.push(long ? { text: `${modeString(node)} ${node.owner} ${node.group} ${n}`, tone: 'dir' } : { text: n, tone: 'dir' })
          continue
        }
        const child = node.children[n]!
        lines.push(long ? longLine(child) : { text: child.type === 'dir' ? `${n}/` : n, tone: toneOf(child) })
      }
      if (entries.length === 0) lines.push({ text: '(dossier vide — essaie `ls -a` pour les fichiers cachés)', tone: 'muted' })
      events.push({ type: 'list', path: res.path, all, long, hiddenShown })
    }
    return out(lines, events)
  },
  decode: (args, world) => decodeFlags('ls', 'list : liste le contenu d\'un dossier (le dossier courant si rien n\'est précisé)', args, FLAGS, world),
}

function toneOf(n: import('../types').FsNode): Line['tone'] {
  if (n.name.startsWith('.')) return 'hidden'
  if (n.type === 'dir') return 'dir'
  if (n.mode & 0o111) return 'exec'
  return 'file'
}

function longLine(n: import('../types').FsNode): Line {
  const size = n.type === 'dir' ? 4096 : new TextEncoder().encode(n.content).length
  const name = n.type === 'dir' ? `${n.name}/` : n.name
  return { text: `${modeString(n)} ${n.owner.padEnd(9)} ${n.group.padEnd(9)} ${String(size).padStart(5)} ${name}`, tone: toneOf(n) }
}
