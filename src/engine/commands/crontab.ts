import type { Command } from './helpers'
import { fail, out } from './helpers'
import { splitOptions } from '../parser'

export const crontab: Command = {
  name: 'crontab',
  summary: 'affiche (-l) ou supprime (-r) les tâches planifiées d\'un compte',
  usage: 'crontab [-u compte] -l | -r',
  example: 'crontab -l',
  run({ world, args }) {
    const { flags, values } = splitOptions(args, ['-u'])
    const who = values['-u'] || world.user
    if (values['-u'] !== undefined && !values['-u'])
      return fail('EUSAGE', 'crontab: il manque le compte après -u', { cause: '-u attend un nom de compte.', next: ['Exemple : `crontab -u www-data -l`.'] })
    if (!world.accounts[who])
      return fail('ENOUSER', `crontab: l'utilisateur « ${who} » n'existe pas`, { cause: `Aucun compte « ${who} ».`, next: ['Liste des comptes : `cat /etc/passwd`.'] })
    if (who !== world.user && world.user !== 'root')
      return fail('EPERM', 'crontab: il faut être root pour utiliser -u', {
        cause: 'Lire ou modifier les tâches d\'un AUTRE compte est réservé à root.',
        next: ['Deviens root avec `su`, puis `crontab -u compte -l`.'],
      })
    if (flags.has('e'))
      return fail('EUNSUPPORTED', 'crontab: -e non disponible dans ce labo', {
        cause: 'Sur un vrai système, `crontab -e` ouvre un éditeur de texte pour modifier les tâches. Ce labo n\'a pas d\'éditeur.',
        next: ['Pour supprimer TOUTES les tâches du compte : `crontab -r` (ou `crontab -u compte -r` en root).'],
      })
    if (flags.has('r')) {
      const removed = world.crontabs[who]?.length ?? 0
      if (removed === 0) return fail('ENOENT', `crontab: pas de crontab pour ${who}`, { cause: `« ${who} » n'a aucune tâche planifiée.`, next: ['Vérifie avec `crontab -l`.'] })
      world.crontabs[who] = []
      return out([{ text: `Tâches planifiées de ${who} supprimées (${removed}).`, tone: 'ok' }], [{ type: 'cronRemove', user: who, removed }])
    }
    if (flags.has('l')) {
      const list = world.crontabs[who] ?? []
      if (list.length === 0) return out([{ text: `pas de crontab pour ${who}`, tone: 'muted' }], [{ type: 'cronList', user: who }])
      return out(
        [{ text: '# min heure jour mois jour-sem  commande', tone: 'muted' }, ...list.map((c) => `${c.schedule}  ${c.command}`)],
        [{ type: 'cronList', user: who }],
      )
    }
    return fail('EUSAGE', 'crontab: précise -l (lister) ou -r (supprimer)', {
      cause: 'crontab seul ne fait rien ici.',
      next: ['Lister : `crontab -l`.', 'Tout supprimer : `crontab -r`.'],
    })
  },
  decode: (args) => {
    const parts = [{ token: 'crontab', explain: 'gère les tâches planifiées (cron) : des commandes lancées automatiquement à heure fixe' }]
    for (let i = 0; i < args.length; i++) {
      const a = args[i] as string
      if (a === '-l') parts.push({ token: a, explain: 'list : affiche les tâches planifiées' })
      else if (a === '-r') parts.push({ token: a, explain: 'remove : supprime TOUTES les tâches du compte' })
      else if (a === '-e') parts.push({ token: a, explain: 'edit : ouvre un éditeur (non disponible dans ce labo)' })
      else if (a === '-u') {
        parts.push({ token: a, explain: 'user : vise le compte qui suit (réservé à root)' })
        if (args[i + 1]) parts.push({ token: args[++i] as string, explain: 'le compte visé' })
      } else parts.push({ token: a, explain: 'argument non reconnu' })
    }
    return parts
  },
}
