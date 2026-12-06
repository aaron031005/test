/**
 * Distance de Levenshtein : nombre minimal de lettres à ajouter, retirer ou remplacer.
 * Variante « Damerau » (OSA) : inverser deux lettres voisines (« sl » → « ls ») compte pour 1,
 * c'est la faute de frappe la plus courante sur mobile.
 */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      const row = d[i]!
      const up = d[i - 1]!
      row[j] = Math.min(up[j]! + 1, row[j - 1]! + 1, up[j - 1]! + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j]!, d[i - 2]![j - 2]! + 1)
    }
  }
  return d[a.length]![b.length]!
}

/**
 * Meilleure suggestion proche. Tolère 1 faute sur les mots courts, 2 au-delà de 4 lettres.
 * Une différence de casse seule est toujours proposée.
 */
export function closest(word: string, candidates: readonly string[]): string | undefined {
  const lower = word.toLowerCase()
  const sameCase = candidates.find((c) => c.toLowerCase() === lower && c !== word)
  if (sameCase) return sameCase
  const max = word.length <= 4 ? 1 : 2
  let best: string | undefined
  let bestD = Infinity
  for (const c of candidates) {
    const d = levenshtein(lower, c.toLowerCase())
    if (d <= max && d < bestD) {
      best = c
      bestD = d
    }
  }
  return best
}
