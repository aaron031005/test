import type { Command } from './helpers'
import { fail, out } from './helpers'

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/

export const ufw: Command = {
  name: 'ufw',
  summary: 'pare-feu : bloque ou autorise une adresse IP (réservé à root)',
  usage: 'ufw status | ufw deny from IP | ufw allow from IP | ufw delete deny from IP',
  example: 'ufw deny from 203.0.113.66',
  run({ world, args }) {
    if (world.user !== 'root')
      return fail('EROOT', 'ERROR: You need to be root to run this script', {
        cause: 'Le pare-feu protège toute la machine : seul root (l\'administrateur) peut le modifier ou même le consulter.',
        next: ['Deviens root avec `su` (mot de passe dans la mission), puis recommence.'],
      })
    const [sub, ...rest] = args.map((a) => a.toLowerCase())
    const fw = world.firewall
    if (sub === 'status') {
      const lines = [{ text: `Status: ${fw.active ? 'active' : 'inactive'}`, tone: fw.active ? ('ok' as const) : ('warn' as const) }]
      if (fw.denied.length) {
        lines.push({ text: 'To                         Action      From', tone: 'muted' as never })
        for (const ip of fw.denied) lines.push({ text: `Anywhere                   DENY IN     ${ip}`, tone: undefined as never })
      }
      return out(lines, [{ type: 'ufwStatus' }])
    }
    if (sub === 'enable') {
      fw.active = true
      return out([{ text: 'Firewall is active and enabled on system startup', tone: 'ok' }])
    }
    const isDelete = sub === 'delete'
    const action = isDelete ? rest[0] : sub
    const tail = isDelete ? rest.slice(1) : rest
    if ((action === 'deny' || action === 'allow') && tail[0] === 'from') {
      const ip = args[args.length - 1] ?? ''
      if (!IPV4.test(ip))
        return fail('EUSAGE', `ERROR: Bad source address « ${ip} »`, {
          cause: 'Une adresse IPv4 = 4 nombres de 0 à 255 séparés par des points.',
          next: ['Exemple : `ufw deny from 203.0.113.66`. Copie l\'IP exactement depuis le journal.'],
        })
      if ((action === 'deny' && !isDelete) || (action === 'allow' && isDelete)) {
        if (!fw.denied.includes(ip)) fw.denied.push(ip)
        if (!fw.active) fw.active = true
        return out([{ text: 'Rule added', tone: 'ok' }, { text: `→ toute connexion venant de ${ip} est maintenant refusée.`, tone: 'muted' }], [{ type: 'ufwDeny', ip }])
      }
      fw.denied = fw.denied.filter((d) => d !== ip)
      return out([{ text: isDelete ? 'Rule deleted' : 'Rule added', tone: 'ok' }], [{ type: 'ufwAllow', ip }])
    }
    return fail('EUSAGE', 'ERROR: Invalid syntax', {
      cause: 'Cette forme de ufw n\'est pas reconnue dans ce labo.',
      next: ['Voir l\'état : `ufw status`.', 'Bloquer une IP : `ufw deny from 203.0.113.66`.'],
    })
  },
  decode: (args) => {
    const parts = [{ token: 'ufw', explain: 'uncomplicated firewall : le pare-feu d\'Ubuntu, il filtre les connexions entrantes. Simplifié ici : seules les règles par IP source.' }]
    const help: Record<string, string> = {
      status: 'affiche si le pare-feu est actif et ses règles',
      deny: 'refuser',
      allow: 'autoriser',
      from: 'en provenance de…',
      delete: 'supprime la règle qui suit',
      enable: 'active le pare-feu',
    }
    for (const a of args) parts.push({ token: a, explain: help[a.toLowerCase()] ?? (IPV4.test(a) ? 'adresse IP visée (IPv4)' : 'argument non reconnu') })
    return parts
  },
}
