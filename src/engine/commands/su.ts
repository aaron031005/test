import type { Command } from './helpers'
import { fail, out } from './helpers'

export const su: Command = {
  name: 'su',
  summary: 'change d\'identité : agir en tant qu\'un autre compte (il faut son mot de passe)',
  usage: 'su [-] [compte]',
  example: 'su admin',
  run({ world, args }) {
    const dash = args.includes('-') || args.includes('-l')
    const target = args.find((a) => !a.startsWith('-')) ?? 'root'
    if (!world.accounts[target])
      return fail('ENOUSER', `su: l'utilisateur ${target} n'existe pas`, {
        cause: `Aucun compte ne s'appelle « ${target} » sur cette machine.`,
        next: ['La liste des comptes est dans /etc/passwd : `cat /etc/passwd` (1er mot de chaque ligne).'],
      })
    if (target === world.user)
      return fail('EUSAGE', `su: tu es déjà ${target}`, { cause: `Tu agis déjà en tant que « ${target} ».`, next: ['Vérifie avec `whoami`.'] })
    if (world.user === 'root') return switchUser(world, target, dash)
    world.pending = { kind: 'su-password', label: 'Mot de passe :', target: dash ? `-${target}` : target }
    return { output: [], prompt: { label: 'Mot de passe :', secret: true } }
  },
  decode: (args) => {
    const parts = [{ token: 'su', explain: 'substitute user : ouvre une session sous un autre compte, avec SES droits. Sans nom = root (l\'administrateur).' }]
    for (const a of args) {
      if (a === '-' || a === '-l') parts.push({ token: a, explain: 'se place aussi dans le dossier personnel du compte (session « complète »)' })
      else parts.push({ token: a, explain: `le compte à utiliser : ${a}. Le mot de passe sera demandé (il ne s'affiche pas quand tu tapes, c'est normal).` })
    }
    return parts
  },
}

export function switchUser(world: import('../types').World, target: string, dash: boolean) {
  world.userStack.push({ user: world.user, cwd: world.cwd })
  world.user = target
  if (dash) world.cwd = world.accounts[target]?.home ?? '/'
  return out(
    [{ text: `Tu agis maintenant en tant que « ${target} ». Tape \`exit\` pour revenir.`, tone: 'ok' }],
    [{ type: 'su', user: target }],
  )
}
