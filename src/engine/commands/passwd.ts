import type { Command } from './helpers'
import { fail } from './helpers'

export const passwd: Command = {
  name: 'passwd',
  summary: 'change un mot de passe (le tien, ou celui de n\'importe qui si tu es root)',
  usage: 'passwd [compte]',
  example: 'passwd stagiaire',
  run({ world, args }) {
    const target = args.find((a) => !a.startsWith('-')) ?? world.user
    if (!world.accounts[target])
      return fail('ENOUSER', `passwd: l'utilisateur « ${target} » n'existe pas`, {
        cause: `Aucun compte « ${target} ».`,
        next: ['Liste des comptes : `cat /etc/passwd`.'],
      })
    if (target !== world.user && world.user !== 'root')
      return fail('EPERM', `passwd: Vous ne pouvez pas changer le mot de passe de ${target}.`, {
        cause: 'Seul root peut changer le mot de passe d\'un AUTRE compte.',
        next: ['Deviens root avec `su` (mot de passe fourni dans la mission), puis recommence.'],
      })
    world.pending = { kind: 'passwd-new', label: 'Nouveau mot de passe :', target }
    return {
      output: [{ text: `Changement du mot de passe de ${target}.`, tone: 'muted' }],
      prompt: { label: 'Nouveau mot de passe :', secret: true },
    }
  },
  decode: (args) => [
    { token: 'passwd', explain: 'change un mot de passe. Simplifié : un vrai passwd demande d\'abord l\'ancien mot de passe quand tu n\'es pas root.' },
    ...args.map((a) => ({ token: a, explain: `compte dont on change le mot de passe : ${a} (seul root peut viser un autre compte que le sien)` })),
  ],
}
