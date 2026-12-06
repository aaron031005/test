import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

type Variant = 'primary' | 'ghost' | 'outline' | 'amber'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-phos text-on-phos font-semibold hover:brightness-110 shadow-[0_0_24px_var(--c-glow)]',
  ghost: 'text-ink hover:bg-surface-2',
  outline: 'border border-line text-ink hover:border-phos hover:text-phos',
  amber: 'border border-amber/50 text-amber hover:bg-amber/10',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  icon?: IconName
  children?: ReactNode
}

/** Bouton de base : cible tactile ≥ 44 px, focus visible. */
export function Button({ variant = 'outline', icon, children, className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}

/** Bouton icône seul : le libellé est obligatoire pour les lecteurs d'écran. */
export function IconButton({ icon, label, className = '', ...rest }: Omit<Props, 'children' | 'icon'> & { icon: IconName; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex size-11 items-center justify-center rounded-xl text-ink transition-colors hover:bg-surface-2 hover:text-phos ${className}`}
      {...rest}
    >
      <Icon name={icon} />
    </button>
  )
}
