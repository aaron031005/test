import type { Command } from './helpers'
import { usage } from './helpers'

export const reponse: Command = {
  name: 'reponse',
  summary: '🎮 commande du jeu : envoie ta réponse à une question d\'enquête',
  usage: 'reponse ta-réponse',
  example: 'reponse 203.0.113.66',
  gameOnly: true,
  run({ args }) {
    const text = args.join(' ').trim()
    if (!text) return usage(reponse, 'il manque ta réponse après le mot reponse.')
    return { output: [{ text: `📨 Réponse envoyée : « ${text} »`, tone: 'accent' }], events: [{ type: 'answer', text }] }
  },
  decode: (args) => [
    { token: 'reponse', explain: '🎮 commande du JEU uniquement : elle n\'existe pas sur un vrai système. Elle sert à répondre aux questions de la mission.' },
    ...(args.length ? [{ token: args.join(' '), explain: 'ta réponse' }] : []),
  ],
}
