/**
 * Types du moteur de terminal simulé.
 * Le moteur est PUR : il ne touche ni au DOM, ni au réseau, ni au vrai système.
 * Toutes les données (fichiers, comptes, processus) sont fictives.
 */

export interface FileNode {
  type: 'file'
  name: string
  owner: string
  group: string
  /** Droits en octal, ex. 0o640 */
  mode: number
  content: string
}

export interface DirNode {
  type: 'dir'
  name: string
  owner: string
  group: string
  mode: number
  children: Record<string, FsNode>
}

export type FsNode = FileNode | DirNode

export interface Account {
  uid: number
  home: string
  /** Mot de passe FICTIF de scénario (jamais un vrai secret). */
  password: string
  groups: string[]
  shell?: string
}

export interface Process {
  pid: number
  user: string
  cpu: number
  command: string
  /** Marqueur pédagogique (invisible pour l'élève) : processus malveillant. */
  intruder?: boolean
  /** Si une entrée cron portant cet identifiant existe encore, le processus revient après un kill. */
  respawnBy?: string
}

export interface CronEntry {
  id: string
  schedule: string
  command: string
  malicious?: boolean
}

export interface Firewall {
  active: boolean
  denied: string[]
}

export interface PendingPrompt {
  kind: 'su-password' | 'passwd-new' | 'passwd-confirm'
  label: string
  /** Utilisateur ciblé par su / passwd */
  target: string
  /** Premier mot de passe saisi (passwd) */
  first?: string
}

export interface World {
  hostname: string
  root: DirNode
  cwd: string
  user: string
  /** Pile d'identités pour su / exit */
  userStack: { user: string; cwd: string }[]
  accounts: Record<string, Account>
  processes: Process[]
  nextPid: number
  crontabs: Record<string, CronEntry[]>
  firewall: Firewall
  pending?: PendingPrompt
}

export type Tone = 'dir' | 'file' | 'hidden' | 'exec' | 'muted' | 'ok' | 'warn' | 'danger' | 'accent'

export interface Line {
  text: string
  tone?: Tone
}

export interface DecodePart {
  token: string
  explain: string
}

export interface Tip {
  /** Cause probable, en français simple */
  cause: string
  /** Marche à suivre, étape par étape */
  next: string[]
}

export type EngineEvent =
  | { type: 'cd'; path: string }
  | { type: 'list'; path: string; all: boolean; long: boolean; hiddenShown: string[] }
  | { type: 'read'; path: string }
  | { type: 'grep'; pattern: string; recursive: boolean; matches: number; fromPipe: boolean }
  | { type: 'find'; path: string; name?: string; results: string[] }
  | { type: 'chmod'; path: string; mode: number }
  | { type: 'su'; user: string }
  | { type: 'exit'; user: string }
  | { type: 'ps'; all: boolean }
  | { type: 'kill'; pid: number; command: string; respawned?: number }
  | { type: 'cronList'; user: string }
  | { type: 'cronRemove'; user: string; removed: number }
  | { type: 'passwd'; user: string }
  | { type: 'ufwDeny'; ip: string }
  | { type: 'ufwAllow'; ip: string }
  | { type: 'ufwStatus' }
  | { type: 'answer'; text: string }
  | { type: 'pipe'; commands: string[] }
  | { type: 'error'; code: ErrorCode }

export type ErrorCode =
  | 'ENOENT'
  | 'EACCES'
  | 'ENOTDIR'
  | 'EISDIR'
  | 'EUSAGE'
  | 'ENOCMD'
  | 'ELOCKED'
  | 'EAUTH'
  | 'EPERM'
  | 'ESRCH'
  | 'EROOT'
  | 'ENOSTDIN'
  | 'EUNSUPPORTED'
  | 'ENOUSER'
  | 'EMISMATCH'

export interface CmdResult {
  output: Line[]
  error?: string
  errorCode?: ErrorCode
  tip?: Tip
  decode: DecodePart[]
  events: EngineEvent[]
  /** « Tu voulais dire … ? » */
  suggestion?: string
  /** Demande à l'interface d'effacer l'écran */
  clear?: boolean
  /** L'entrée suivante est une saisie de mot de passe (à masquer). */
  prompt?: { label: string; secret: boolean }
}

export interface RunOptions {
  /** Commandes autorisées dans la leçon (toutes si absent). */
  allowed?: readonly string[]
}

export interface RunOutput {
  world: World
  result: CmdResult
}
