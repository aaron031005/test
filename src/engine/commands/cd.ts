import type { Command } from './helpers'
import { describePath, fail, out, pathError } from './helpers'
import { access, can } from '../vfs'

export const cd: Command = {
  name: 'cd',
  summary: 'change de dossier (change directory)',
  usage: 'cd [dossier]',
  example: 'cd /home/coco',
  run({ world, args }) {
    if (args.length > 1)
      return fail('EUSAGE', 'cd: trop d\'arguments', {
        cause: 'cd ne prend qu\'UNE destination. Un nom avec des espaces doit être entre guillemets.',
        next: ['Exemple : `cd "mes notes"` ou `cd /var/log`.'],
      })
    const target = args[0] ?? '~'
    const res = access(world, target)
    if (!res.ok) return pathError('cd', target, res, world)
    if (res.node.type !== 'dir')
      return fail('ENOTDIR', `cd: ${target}: N'est pas un dossier`, {
        cause: `« ${target} » est un fichier. On entre dans un dossier, on LIT un fichier.`,
        next: [`Pour lire ce fichier : \`cat ${target}\`.`],
      })
    if (!can(world, res.node, 'x'))
      return fail('EACCES', `cd: ${target}: Permission non accordée`, {
        cause: `Pour entrer dans un dossier il faut le droit « x » (traverser). En tant que « ${world.user} », tu ne l'as pas.`,
        next: [`Regarde ses droits : \`ls -l\` sur le dossier parent.`, 'C\'est peut-être exactement ce que la mission veut te montrer.'],
      })
    world.cwd = res.path
    return out([], [{ type: 'cd', path: res.path }])
  },
  decode: (args, world) => [
    { token: 'cd', explain: 'change directory : te déplace dans un autre dossier. Sans rien après, te ramène chez toi (~).' },
    ...args.map((a) => ({ token: a, explain: describePath(a, world) })),
  ],
}
