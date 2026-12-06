import { useMemo, useState } from 'react'
import type { HistoryEntry, World } from '../../engine'
import { buildTree, revealedPaths, type TreeItem } from './buildTree'
import { Icon } from '../../ui/Icon'

interface Props {
  world: World
  history: readonly HistoryEntry[]
  /** Insère une adresse complète dans la ligne de commande */
  onInsert(path: string): void
}

export function TreeView({ world, history, onInsert }: Props) {
  const revealed = useMemo(() => revealedPaths(history), [history])
  const tree = useMemo(() => buildTree(world, revealed), [world, revealed])
  // Ouverts / fermés par l'élève. Par défaut, le chemin jusqu'à l'endroit où tu es est ouvert.
  const [opened, setOpened] = useState<Set<string>>(() => new Set())
  const [closed, setClosed] = useState<Set<string>>(() => new Set())
  const isOpen = (item: TreeItem) => item.path === '/' || opened.has(item.path) || (item.onCwdPath && !closed.has(item.path))
  const toggle = (item: TreeItem) => {
    const wasOpen = isOpen(item)
    const edit = (set: Set<string>, add: boolean) => {
      const next = new Set(set)
      if (add) next.add(item.path)
      else next.delete(item.path)
      return next
    }
    setOpened((s) => edit(s, !wasOpen))
    setClosed((s) => edit(s, wasOpen))
  }

  return (
    <div>
      <p className="mb-3 text-[14px] leading-snug text-muted">
        <span aria-hidden>📍</span> = tu es ici. Touche un nom pour mettre son adresse complète dans la commande.
      </p>
      <ul role="tree" aria-label="Arborescence des fichiers" className="font-mono text-[13.5px]">
        <Node item={tree} depth={0} isOpen={isOpen} toggle={toggle} onInsert={onInsert} />
      </ul>
      <p className="mt-4 text-[13px] text-muted">
        <span className="text-amber">Ambre</span> = fichier caché déjà découvert · <Icon name="lock" size={13} className="inline" /> = contenu interdit pour «&nbsp;{world.user}&nbsp;».
      </p>
    </div>
  )
}

function Node({ item, depth, isOpen: isOpenFn, toggle, onInsert }: { item: TreeItem; depth: number; isOpen(i: TreeItem): boolean; toggle(i: TreeItem): void; onInsert(p: string): void }) {
  const isOpen = isOpenFn(item)
  const isDir = item.type === 'dir'
  const color = item.isCwd ? 'text-phos font-bold' : item.hidden ? 'text-amber' : isDir ? 'text-cyan' : 'text-ink'
  return (
    <li role="treeitem" aria-expanded={isDir && !item.locked ? isOpen : undefined} aria-current={item.isCwd ? 'location' : undefined} aria-selected={item.isCwd}>
      <div className={`flex min-h-10 items-center rounded-lg ${item.isCwd ? 'bg-phos/10' : ''}`} style={{ paddingLeft: depth * 14 }}>
        {isDir && !item.locked && item.path !== '/' ? (
          <button type="button" onClick={() => toggle(item)} className="inline-flex size-9 items-center justify-center text-muted hover:text-ink" aria-label={`${isOpen ? 'Replier' : 'Déplier'} ${item.name}`}>
            <Icon name="chevron" size={14} className={`transition-transform ${isOpen ? 'rotate-90' : ''}`} />
          </button>
        ) : (
          <span className="inline-block w-9" aria-hidden />
        )}
        <button type="button" onClick={() => onInsert(item.path)} className={`min-h-10 truncate rounded px-1 text-left hover:underline ${color}`} title={`Insérer ${item.path}`}>
          {item.isCwd && <span aria-hidden>📍 </span>}
          {item.name}
          {isDir && item.path !== '/' ? '/' : ''}
          {item.isCwd && <span className="sr-only"> (tu es ici)</span>}
          {item.hidden && <span className="sr-only"> (caché)</span>}
        </button>
        {item.locked && (
          <span className="ml-1 text-muted" title="Tu n'as pas le droit de voir ce qu'il contient">
            <Icon name="lock" size={14} />
            <span className="sr-only"> (contenu interdit)</span>
          </span>
        )}
      </div>
      {isDir && isOpen && item.children && item.children.length > 0 && (
        <ul role="group">
          {item.children.map((c) => (
            <Node key={c.path} item={c} depth={depth + 1} isOpen={isOpenFn} toggle={toggle} onInsert={onInsert} />
          ))}
        </ul>
      )}
    </li>
  )
}
