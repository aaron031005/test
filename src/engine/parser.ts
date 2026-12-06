/**
 * Analyse d'une ligne tapée : tolérance mobile (guillemets typographiques, espaces multiples,
 * majuscules sur le nom de commande) puis découpage en mots et en tubes « | ».
 */

export interface Segment {
  /** Nom de commande en minuscules */
  name: string
  /** Nom tel que tapé */
  rawName: string
  args: string[]
  raw: string
}

export interface Parsed {
  segments: Segment[]
  /** Symboles non pris en charge rencontrés hors guillemets (> < ; & $( `) */
  unsupported?: string
  unclosedQuote?: boolean
}

/** Remplace ce que les claviers mobiles insèrent tout seuls. */
export function normalize(input: string): string {
  return input
    .replace(/[“”„«»″]/g, '"') // “ ” „ « » ″
    .replace(/[‘’‚′´`]/g, "'") // ‘ ’ ‚ ′ ´ `
    .replace(/[–—−]/g, '-') // – — − (tirets de mobile devant les options)
    .replace(/\u00A0|\u202F/g, ' ') // espaces insécables
    .replace(/…/g, '...')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
}

export function parse(input: string): Parsed {
  const text = normalize(input)
  const segments: Segment[] = []
  let words: string[] = []
  let current = ''
  let hasCurrent = false
  let quote: '"' | "'" | null = null
  let rawStart = 0
  let unsupported: string | undefined

  const pushWord = () => {
    if (hasCurrent) words.push(current)
    current = ''
    hasCurrent = false
  }
  const pushSegment = (end: number) => {
    pushWord()
    const raw = text.slice(rawStart, end).trim()
    if (words.length > 0) {
      const [rawName, ...args] = words as [string, ...string[]]
      segments.push({ name: rawName.toLowerCase(), rawName, args, raw })
    } else {
      segments.push({ name: '', rawName: '', args: [], raw })
    }
    words = []
  }

  for (let i = 0; i < text.length; i++) {
    const c = text[i] as string
    if (quote) {
      if (c === quote) quote = null
      else current += c
      continue
    }
    if (c === '"' || c === "'") {
      quote = c
      hasCurrent = true
    } else if (c === ' ') {
      pushWord()
    } else if (c === '|') {
      pushSegment(i)
      rawStart = i + 1
    } else if ('><;&'.includes(c) || (c === '$' && text[i + 1] === '(')) {
      unsupported ??= c === '$' ? '$(' : c
      current += c
      hasCurrent = true
    } else {
      current += c
      hasCurrent = true
    }
  }
  pushSegment(text.length)
  const result: Parsed = { segments: text === '' ? [] : segments }
  if (unsupported) result.unsupported = unsupported
  if (quote) result.unclosedQuote = true
  return result
}

/**
 * Sépare options et arguments. Accepte « -la » = « -l -a ». Une option qui attend une valeur
 * (ex. -name, -n, -u) est listée dans `withValue`.
 */
export function splitOptions(
  args: string[],
  withValue: readonly string[] = [],
): { flags: Set<string>; values: Record<string, string>; rest: string[]; unknownLong: string[] } {
  const flags = new Set<string>()
  const values: Record<string, string> = {}
  const rest: string[] = []
  const unknownLong: string[] = []
  for (let i = 0; i < args.length; i++) {
    const a = args[i] as string
    if (withValue.includes(a)) {
      const v = args[i + 1]
      if (v !== undefined) {
        values[a] = v
        i++
      } else values[a] = ''
    } else if (a.startsWith('--') && a.length > 2) {
      unknownLong.push(a)
    } else if (a.startsWith('-') && a.length > 1 && !/^-\d+$/.test(a)) {
      for (const ch of a.slice(1)) flags.add(ch)
    } else {
      rest.push(a)
    }
  }
  return { flags, values, rest, unknownLong }
}
