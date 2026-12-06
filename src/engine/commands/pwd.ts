import type { Command } from './helpers'
import { out } from './helpers'

export const pwd: Command = {
  name: 'pwd',
  summary: 'affiche le dossier où tu es (print working directory)',
  usage: 'pwd',
  example: 'pwd',
  run: ({ world }) => out([{ text: world.cwd, tone: 'accent' }]),
  decode: () => [{ token: 'pwd', explain: 'print working directory : affiche l\'adresse complète du dossier où tu te trouves' }],
}
