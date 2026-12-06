import type { Command } from './helpers'

export const clear: Command = {
  name: 'clear',
  summary: 'efface l\'écran du terminal (rien n\'est supprimé)',
  usage: 'clear',
  example: 'clear',
  run: () => ({ output: [], clear: true }),
  decode: () => [{ token: 'clear', explain: 'efface l\'affichage. Les fichiers et l\'historique ne bougent pas.' }],
}
