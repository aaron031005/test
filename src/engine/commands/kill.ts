import type { Command } from './helpers'
import { fail, out } from './helpers'

export const kill: Command = {
  name: 'kill',
  summary: 'arrête un processus grâce à son numéro (PID)',
  usage: 'kill [-9] PID',
  example: 'kill 4242',
  run({ world, args }) {
    const pids = args.filter((a) => !a.startsWith('-'))
    if (pids.length === 0)
      return fail('EUSAGE', 'kill: il manque le numéro du processus', {
        cause: 'kill a besoin du PID (numéro) du processus à arrêter.',
        next: ['Trouve le PID avec `ps aux` (2e colonne), puis `kill PID`.'],
      })
    const lines: import('../types').Line[] = []
    const events: import('../types').EngineEvent[] = []
    for (const raw of pids) {
      const pid = Number(raw)
      if (!Number.isInteger(pid))
        return fail('EUSAGE', `kill: ${raw}: arguments doivent être des identifiants de processus`, {
          cause: `« ${raw} » n'est pas un numéro. kill ne prend pas le NOM du programme, mais son PID.`,
          next: ['Trouve le PID avec `ps aux`.'],
        })
      const idx = world.processes.findIndex((p) => p.pid === pid)
      const proc = world.processes[idx]
      if (!proc)
        return fail('ESRCH', `kill: (${pid}) - Aucun processus de ce type`, {
          cause: `Aucun processus ne porte le numéro ${pid}. Il a peut-être déjà été arrêté… ou il est revenu avec un AUTRE numéro.`,
          next: ['Relance `ps aux` pour voir les PID actuels.'],
        })
      if (world.user !== 'root' && proc.user !== world.user)
        return fail('EPERM', `kill: (${pid}) - Opération non permise`, {
          cause: `Ce processus appartient à « ${proc.user} ». Seul son propriétaire ou root peut l'arrêter.`,
          next: ['Deviens root avec `su` si la mission le prévoit.'],
        })
      world.processes.splice(idx, 1)
      const cronAlive = proc.respawnBy && Object.values(world.crontabs).some((list) => list.some((c) => c.id === proc.respawnBy))
      if (cronAlive) {
        const reborn = { ...proc, pid: world.nextPid++ }
        world.processes.push(reborn)
        lines.push({ text: `Processus ${pid} arrêté.`, tone: 'ok' })
        lines.push({ text: `[1 minute plus tard] « ${proc.command} » est revenu avec le PID ${reborn.pid}.`, tone: 'warn' })
        events.push({ type: 'kill', pid, command: proc.command, respawned: reborn.pid })
      } else {
        lines.push({ text: `Processus ${pid} arrêté.`, tone: 'ok' })
        events.push({ type: 'kill', pid, command: proc.command })
      }
    }
    const res = out(lines, events)
    if (events.some((e) => e.type === 'kill' && e.respawned))
      res.tip = {
        cause: 'Le processus est revenu : quelque chose le relance automatiquement. C\'est de la PERSISTANCE.',
        next: ['Cherche ce qui le relance : les tâches planifiées, avec `crontab -l` (ou `crontab -u compte -l` en root).', 'Coupe la persistance d\'abord, tue ensuite.'],
      }
    return res
  },
  decode: (args) => [
    { token: 'kill', explain: 'envoie un signal d\'arrêt à un processus désigné par son PID' },
    ...args.map((a) =>
      a === '-9'
        ? { token: a, explain: 'signal 9 (SIGKILL) : arrêt immédiat, sans laisser le programme se fermer proprement' }
        : a === '-15'
          ? { token: a, explain: 'signal 15 (SIGTERM, celui par défaut) : demande poliment au programme de s\'arrêter' }
          : { token: a, explain: `PID ${a} : le numéro unique du processus (visible dans ps aux)` },
    ),
  ],
}
