import { useEffect, useRef, type ReactNode } from 'react'
import { IconButton } from './Button'

interface Props {
  open: boolean
  onClose(): void
  title: string
  /** bottom : tiroir mobile ; right : panneau latéral ; auto : bas sur mobile, droite dès 768 px */
  side?: 'bottom' | 'right' | 'auto'
  children: ReactNode
}

/**
 * Panneau modal basé sur <dialog> natif : piège du focus, touche Échap et arrière-plan inerte
 * fournis par le navigateur.
 */
export function Sheet({ open, onClose, title, side = 'auto', children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const pos =
    side === 'bottom'
      ? 'sheet-bottom'
      : side === 'right'
        ? 'sheet-right'
        : 'sheet-bottom md:sheet-right'

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      className={`sheet ${pos} bg-surface text-ink`}
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-2 border-b border-line px-4 py-2">
          <h2 className="font-mono text-sm tracking-wider text-phos uppercase">{title}</h2>
          <IconButton icon="close" label="Fermer" onClick={onClose} className="ml-auto" />
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">{children}</div>
      </div>
    </dialog>
  )
}
