import type { Command } from './helpers'
import { fail, out } from './helpers'

export const exit: Command = {
  name: 'exit',
  summary: 'quitte l\'identité prise avec su et revient à la précédente',
  usage: 'exit',
  example: 'exit',
  run({ world }) {
    const prev = world.userStack.pop()
    if (!prev)
      return fail('EUSAGE', 'exit: rien à quitter', {
        cause: `Tu es déjà sur ton identité de départ (« ${world.user} »). Sur un vrai terminal, exit fermerait la fenêtre.`,
        next: ['exit sert à revenir en arrière après un `su`.'],
      })
    const left = world.user
    world.user = prev.user
    world.cwd = prev.cwd
    return out([{ text: `logout — retour à « ${prev.user} »`, tone: 'muted' }], [{ type: 'exit', user: left }])
  },
  decode: () => [{ token: 'exit', explain: 'ferme la session ouverte avec su et te rend ton identité précédente' }],
}
