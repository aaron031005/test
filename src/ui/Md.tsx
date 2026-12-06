import { Fragment } from 'react'

/** Rend le `code` entre accents graves dans un texte (conseils, indices). Pas de HTML injecté. */
export function Md({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('`') && p.endsWith('`') && p.length > 2 ? (
          <code key={i} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.9em] text-cyan">
            {p.slice(1, -1)}
          </code>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  )
}
