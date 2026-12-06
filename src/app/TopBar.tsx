import type { ReactNode } from 'react'
import { Link } from 'wouter'
import { IconButton } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { useProgress } from '../store/progress'
import { useUi } from '../store/ui'

interface Props {
  title: string
  back?: { href: string; label: string }
  /** Actions propres à l'écran (ex. « Je suis perdu ») */
  extra?: ReactNode
}

export function TopBar({ title, back, extra }: Props) {
  const theme = useProgress((s) => s.theme)
  const toggleTheme = useProgress((s) => s.toggleTheme)
  const open = useUi((s) => s.open)
  return (
    <header className="flex items-center gap-1 px-2 pt-[max(0.25rem,env(safe-area-inset-top))] pb-1">
      {back ? (
        <Link href={back.href} className="inline-flex size-11 items-center justify-center rounded-xl hover:bg-surface-2 hover:text-phos" aria-label={back.label} title={back.label}>
          <Icon name="back" />
        </Link>
      ) : (
        <span className="inline-flex size-11 items-center justify-center text-phos" aria-hidden>
          <Icon name="shield" />
        </span>
      )}
      <h1 className="min-w-0 flex-1 truncate font-mono text-[13px] tracking-[0.18em] text-muted uppercase">{title}</h1>
      {extra}
      <IconButton icon="book" label="Aide-mémoire des commandes" onClick={() => open('cheat')} />
      <IconButton icon="search" label="Lexique" onClick={() => open('lexicon')} />
      <IconButton icon={theme === 'dark' ? 'sun' : 'moon'} label={theme === 'dark' ? 'Passer en thème clair' : 'Passer en thème sombre'} onClick={toggleTheme} />
    </header>
  )
}
