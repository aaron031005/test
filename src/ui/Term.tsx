import type { ReactNode } from 'react'
import { useUi } from '../store/ui'

/**
 * Terme technique cliquable : ouvre le lexique sur sa définition.
 * (Les leçons du jalon M3 l'utilisent à la première apparition de chaque terme.)
 */
export function Term({ id, children }: { id: string; children: ReactNode }) {
  const open = useUi((s) => s.open)
  return (
    <button type="button" onClick={() => open('lexicon', id)} className="cursor-help border-b border-dotted border-cyan text-inherit hover:text-cyan" aria-label={`${typeof children === 'string' ? children : ''} : voir la définition`}>
      {children}
    </button>
  )
}
