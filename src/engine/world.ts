import type { Account, CronEntry, Process, World } from './types'
import { buildFs, type FsSpecEntry } from './vfs'

export interface WorldSpec {
  hostname?: string
  /** Compte de départ */
  user: string
  /** Dossier de départ (dossier personnel du compte par défaut) */
  cwd?: string
  accounts: Record<string, Partial<Account> & { password: string }>
  fs: Record<string, FsSpecEntry>
  processes?: (Omit<Process, 'pid'> & { pid?: number })[]
  crontabs?: Record<string, CronEntry[]>
  firewall?: { active?: boolean; denied?: string[] }
}

/** Mot de passe root par défaut : impossible à taper, donc `su` échoue si le scénario n'en fournit pas. */
const LOCKED = '\u0000verrouille'

const BASE_PROCESSES: Omit<Process, 'pid'>[] = [
  { user: 'root', cpu: 0.0, command: '/sbin/init' },
  { user: 'root', cpu: 0.1, command: '/usr/sbin/cron -f' },
  { user: 'root', cpu: 0.0, command: '/usr/sbin/sshd -D' },
]

/**
 * Fabrique un monde complet et cohérent à partir d'une description courte :
 * comptes → /etc/passwd, dossiers personnels, processus système de base.
 */
export function createWorld(spec: WorldSpec): World {
  const accounts: Record<string, Account> = {}
  let uid = 1000
  const all: WorldSpec['accounts'] = { root: { password: LOCKED }, ...spec.accounts }
  for (const [name, a] of Object.entries(all)) {
    const isRoot = name === 'root'
    accounts[name] = {
      uid: a.uid ?? (isRoot ? 0 : uid++),
      home: a.home ?? (isRoot ? '/root' : `/home/${name}`),
      password: a.password,
      groups: a.groups ?? [name],
      shell: a.shell ?? '/bin/bash',
    }
  }
  const passwdFile = Object.entries(accounts)
    .map(([n, a]) => `${n}:x:${a.uid}:${a.uid}:${n}:${a.home}:${a.shell}`)
    .join('\n')

  const fsSpec: Record<string, FsSpecEntry> = {
    '/etc/': {},
    '/etc/passwd': { content: passwdFile + '\n', mode: 0o644 },
    '/etc/hostname': { content: `${spec.hostname ?? 'labo'}\n`, mode: 0o644 },
    '/tmp/': { mode: 0o777 },
    '/var/log/': { mode: 0o755 },
    '/root/': { mode: 0o700 },
    '/home/': {},
  }
  for (const [name, a] of Object.entries(accounts)) {
    if (name !== 'root' && a.home.startsWith('/home/')) fsSpec[`${a.home}/`] = { owner: name, mode: 0o750 }
  }
  Object.assign(fsSpec, spec.fs)

  let pid = 1
  const processes: Process[] = []
  for (const p of BASE_PROCESSES) processes.push({ ...p, pid: pid++ })
  pid = 300
  for (const p of spec.processes ?? []) {
    const realPid = p.pid ?? pid
    processes.push({ ...p, pid: realPid })
    pid = Math.max(pid, realPid) + 17
  }
  const user = spec.user
  return {
    hostname: spec.hostname ?? 'labo',
    root: buildFs(fsSpec),
    cwd: spec.cwd ?? accounts[user]?.home ?? '/',
    user,
    userStack: [],
    accounts,
    processes,
    nextPid: pid + 1000,
    crontabs: structuredClone(spec.crontabs ?? {}),
    firewall: { active: spec.firewall?.active ?? false, denied: [...(spec.firewall?.denied ?? [])] },
  }
}
