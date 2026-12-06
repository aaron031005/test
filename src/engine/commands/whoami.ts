import type { Command } from './helpers'
import { out } from './helpers'

export const whoami: Command = {
  name: 'whoami',
  summary: 'affiche sous quelle identité (quel compte) tu agis',
  usage: 'whoami',
  example: 'whoami',
  run: ({ world }) => out([{ text: world.user, tone: 'accent' }]),
  decode: () => [{ token: 'whoami', explain: '« who am I » : le compte sous lequel tu agis. Tes droits dépendent de lui.' }],
}
