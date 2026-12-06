import type { Command } from './helpers'
import { out } from './helpers'

export const ps: Command = {
  name: 'ps',
  summary: 'liste les processus (programmes en cours). « ps aux » = tous',
  usage: 'ps [aux]',
  example: 'ps aux',
  run({ world, args }) {
    const joined = args.join('').replace(/-/g, '')
    const all = /[ae]/.test(joined)
    const procs = world.processes.filter((p) => all || p.user === world.user).sort((a, b) => a.pid - b.pid)
    const lines = [{ text: 'USER         PID  %CPU COMMAND', tone: 'muted' as const }]
    for (const p of procs) lines.push({ text: `${p.user.padEnd(10)} ${String(p.pid).padStart(5)} ${p.cpu.toFixed(1).padStart(5)} ${p.command}`, tone: undefined as never })
    return out(lines, [{ type: 'ps', all }])
  },
  decode: (args) => [
    { token: 'ps', explain: 'process status : photo des programmes qui tournent. Sans option : seulement les tiens.' },
    ...args.map((a) => ({
      token: a,
      explain:
        a.replace(/-/g, '') === 'aux'
          ? 'a = de tous les utilisateurs · u = avec le propriétaire et le %CPU · x = même ceux sans terminal (services, tâches de fond)'
          : a === '-ef' || a === '-e'
            ? 'e = tous les processus (équivalent de aux, autre style)'
            : 'option non gérée ici (essaie `ps aux`)',
    })),
  ],
}
