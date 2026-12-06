/**
 * Générateur de journaux d'authentification FICTIFS et déterministes (mêmes lignes à chaque partie).
 * Les IP utilisées sont réservées à la documentation (RFC 5737) : 192.0.2.x, 198.51.100.x, 203.0.113.x.
 */

export interface LogEvent {
  kind: 'fail-root' | 'fail-invalid' | 'fail-user' | 'accept' | 'cron'
  ip?: string
  user?: string
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

export function authLog(events: LogEvent[], host: string, startMinute = 2 * 60 + 58): string {
  let sec = startMinute * 60
  let pid = 2100
  let port = 50112
  const lines = events.map((e, i) => {
    sec += 7 + ((i * 13) % 23)
    const h = Math.floor(sec / 3600) % 24
    const m = Math.floor(sec / 60) % 60
    const s = sec % 60
    const stamp = `Dec  6 ${pad(h)}:${pad(m)}:${pad(s)} ${host}`
    pid += 3
    port += 37
    switch (e.kind) {
      case 'fail-root':
        return `${stamp} sshd[${pid}]: Failed password for root from ${e.ip} port ${port} ssh2`
      case 'fail-invalid':
        return `${stamp} sshd[${pid}]: Failed password for invalid user ${e.user} from ${e.ip} port ${port} ssh2`
      case 'fail-user':
        return `${stamp} sshd[${pid}]: Failed password for ${e.user} from ${e.ip} port ${port} ssh2`
      case 'accept':
        return `${stamp} sshd[${pid}]: Accepted password for ${e.user} from ${e.ip} port ${port} ssh2`
      case 'cron':
        return `${stamp} CRON[${pid}]: pam_unix(cron:session): session opened for user root`
    }
  })
  return lines.join('\n') + '\n'
}

/** Répète un événement n fois */
export const times = (n: number, e: LogEvent): LogEvent[] => Array.from({ length: n }, () => e)

/** Mélange déterministe en entrelaçant des listes */
export function interleave(...lists: LogEvent[][]): LogEvent[] {
  const out: LogEvent[] = []
  const copies = lists.map((l) => [...l])
  let i = 0
  while (copies.some((l) => l.length)) {
    const l = copies[i % copies.length]!
    const e = l.shift()
    if (e) out.push(e)
    i++
  }
  return out
}
