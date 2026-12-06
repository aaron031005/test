/**
 * Accès aux capacités de l'artefact Claude (base de données, compte, « demander à Claude »).
 * En dehors d'un artefact (dev local, Netlify), `window.claude` n'existe pas : tout renvoie null
 * et l'appli marche en mode local, sans erreur.
 */

export interface DocSnap {
  exists: boolean
  data(): Record<string, unknown> | undefined
  metadata: { fromCache: boolean; hasPendingWrites: boolean }
}
export interface DocRef {
  get(): Promise<DocSnap>
  set(data: Record<string, unknown>): Promise<void>
}
export interface Db {
  doc(path: string): DocRef
}
export interface UserCap {
  id(): Promise<string | null>
}
export interface SampleMessage {
  role: 'user' | 'assistant'
  content: string
}
export interface SampleError {
  code: string
  message: string
  text?: string
}
export interface SampleFn {
  (
    input: string | SampleMessage[],
    opts?: {
      onText?: (u: { text: string; delta: string }) => void
      signal?: AbortSignal
      modelTier?: 'quick' | 'default' | 'complex'
      cache?: boolean
    },
  ): Promise<{ text: string; truncated: boolean }>
}

interface CapMap {
  db: Db
  user: UserCap
  sample: SampleFn
}

interface ClaudeGlobal {
  use<K extends keyof CapMap>(name: K): Promise<CapMap[K] | null>
}

function host(): ClaudeGlobal | undefined {
  const c = (globalThis as { claude?: ClaudeGlobal }).claude
  return c && typeof c.use === 'function' ? c : undefined
}

const cache = new Map<string, Promise<unknown>>()

export function getCapability<K extends keyof CapMap>(name: K): Promise<CapMap[K] | null> {
  let p = cache.get(name) as Promise<CapMap[K] | null> | undefined
  if (!p) {
    const c = host()
    p = c ? c.use(name).catch(() => null) : Promise.resolve(null)
    cache.set(name, p)
  }
  return p
}

export const isSampleError = (e: unknown): e is SampleError => typeof e === 'object' && e !== null && 'code' in e
