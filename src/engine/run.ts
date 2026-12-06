import type { CmdResult, DecodePart, EngineEvent, RunOptions, RunOutput, World } from './types'
import { parse } from './parser'
import { COMMAND_NAMES, OUTSIDE, getCommand } from './registry'
import { closest } from './suggest'
import { switchUser } from './commands/su'

const PIPE_EXPLAIN = 'tube (pipe) : envoie le résultat de la commande de gauche comme entrée à la commande de droite'

function empty(): CmdResult {
  return { output: [], decode: [], events: [] }
}

function errorResult(code: CmdResult['errorCode'], error: string, cause: string, next: string[], extra: Partial<CmdResult> = {}): CmdResult {
  return { output: [], decode: [], events: [{ type: 'error', code: code ?? 'EUSAGE' }], error, errorCode: code, tip: { cause, next }, ...extra }
}

/** Annule une saisie de mot de passe en cours (bouton « Annuler » / Ctrl+C). */
export function cancelPending(world: World): World {
  if (!world.pending) return world
  const next = structuredClone(world)
  delete next.pending
  return next
}

/**
 * Exécute une ligne tapée par l'élève. Fonction pure : le monde reçu n'est jamais modifié,
 * un nouveau monde est renvoyé.
 */
export function run(input: World, line: string, opts: RunOptions = {}): RunOutput {
  const world = structuredClone(input)

  if (world.pending) return { world, result: answerPrompt(world, line) }

  const parsed = parse(line)
  if (parsed.segments.length === 0) return { world, result: empty() }

  if (parsed.unclosedQuote)
    return {
      world,
      result: errorResult('EUSAGE', 'erreur : guillemet non fermé', 'Un guillemet a été ouvert mais jamais refermé.', [
        'Ferme-le à la fin du texte, ex. `grep "Failed password" auth.log`.',
      ]),
    }
  if (parsed.unsupported) {
    const sym = parsed.unsupported
    const what: Record<string, string> = {
      '>': 'La redirection « > » écrit le résultat dans un fichier.',
      '<': 'La redirection « < » lit un fichier comme entrée.',
      ';': 'Le « ; » enchaîne plusieurs commandes sur une ligne.',
      '&': 'Le « & » lance une commande en arrière-plan (ou « && » enchaîne sous condition).',
      '$(': 'Le « $( ) » insère le résultat d\'une commande dans une autre.',
    }
    return {
      world,
      result: errorResult('EUNSUPPORTED', `« ${sym} » n'est pas disponible dans ce labo`, `${what[sym] ?? ''} C'est du vrai shell, mais ce labo ne le simule pas.`, [
        'Tape une commande à la fois.',
        'Pour enchaîner deux commandes, utilise le tube « | ».',
        'Si c\'est un texte à chercher, mets-le entre guillemets.',
      ]),
    }
  }

  const decode: DecodePart[] = []
  const events: EngineEvent[] = []
  let stdin: string[] | undefined
  let last: CmdResult = empty()
  const segs = parsed.segments

  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i]!
    if (i > 0) decode.push({ token: '|', explain: PIPE_EXPLAIN })
    if (seg.name === '') {
      return {
        world,
        result: errorResult('EUSAGE', 'erreur de syntaxe près de « | »', 'Il manque une commande d\'un côté du tube « | ».', [
          'Forme : `commande1 | commande2`, ex. `cat auth.log | grep Failed`.',
        ], { decode }),
      }
    }
    const cmd = getCommand(seg.name)
    if (!cmd) return { world, result: { ...unknownCommand(seg.rawName, opts), decode } }
    if (opts.allowed && !opts.allowed.includes(cmd.name) && cmd.name !== 'help' && cmd.name !== 'clear') {
      return {
        world,
        result: errorResult('ELOCKED', `${seg.name}: pas encore débloquée`, `« ${cmd.name} » existe bien, mais tu la découvriras dans une prochaine leçon.`, [
          'Tape `help` pour voir les commandes disponibles maintenant.',
        ], { decode }),
      }
    }
    const parts = cmd.decode(seg.args, world)
    if (seg.rawName !== seg.name && parts[0])
      parts[0] = {
        ...parts[0],
        explain: `${parts[0].explain} (tu as tapé « ${seg.rawName} » : accepté ici, mais un vrai Linux exige des minuscules)`,
      }
    decode.push(...parts)
    const r = cmd.run({ world, args: seg.args, stdin, piped: i < segs.length - 1, name: seg.rawName, allowed: opts.allowed })
    events.push(...(r.events ?? []))
    last = { ...r, decode, events }
    if (r.error) return { world, result: last }
    stdin = r.output.map((l) => l.text)
  }
  if (segs.length > 1) events.push({ type: 'pipe', commands: segs.map((s) => s.name) })
  return { world, result: { ...last, decode, events } }
}

function unknownCommand(raw: string, opts: RunOptions): CmdResult {
  const lower = raw.toLowerCase()
  const outside = OUTSIDE[lower]
  if (outside) {
    return errorResult('ENOCMD', `${raw} : non disponible ici`, outside.cause, outside.use ? [`Essaie \`${outside.use}\` — \`help ${outside.use}\` pour le mode d'emploi.`] : ['Tape `help` pour voir les commandes disponibles.'], outside.use ? { suggestion: outside.use } : {})
  }
  const pool = opts.allowed ? COMMAND_NAMES.filter((n) => opts.allowed!.includes(n) || n === 'help') : COMMAND_NAMES
  const near = closest(lower, pool)
  if (near)
    return errorResult('ENOCMD', `${raw} : commande introuvable`, `« ${raw} » n'existe pas. Probablement une faute de frappe.`, [`Tu voulais dire \`${near}\` ?`], { suggestion: near })
  return errorResult('ENOCMD', `${raw} : commande introuvable`, `« ${raw} » n'est pas une commande connue de ce terminal.`, [
    'Tape `help` pour voir la liste des commandes disponibles.',
    'Le premier mot doit être une commande (ls, cd, cat…), les mots suivants sont ses paramètres.',
  ])
}

function answerPrompt(world: World, line: string): CmdResult {
  const pending = world.pending!
  const value = line.replace(/[\r\n]/g, '')
  delete world.pending
  if (pending.kind === 'su-password') {
    const dash = pending.target.startsWith('-')
    const target = dash ? pending.target.slice(1) : pending.target
    if (world.accounts[target]?.password === value) {
      const r = switchUser(world, target, dash)
      return { output: r.output, events: r.events ?? [], decode: [] }
    }
    return errorResult('EAUTH', 'su: Échec de l\'authentification', 'Mauvais mot de passe. Rien ne s\'affiche quand tu tapes un mot de passe : c\'est normal, c\'est une protection.', [
      'Les majuscules comptent. Relis la mission ou le fichier où tu l\'as trouvé, puis recommence avec `su`.',
    ], { events: [{ type: 'error', code: 'EAUTH' }] })
  }
  if (pending.kind === 'passwd-new') {
    if (value.length < 8)
      return errorResult('EUSAGE', 'MOT DE PASSE INCORRECT : trop court', 'Un mot de passe de moins de 8 caractères se devine en quelques secondes par force brute.', [
        'Recommence avec `passwd` et choisis au moins 8 caractères. Mieux : une phrase de 3-4 mots.',
      ])
    if (value === world.accounts[pending.target]?.password)
      return errorResult('EUSAGE', 'Le mot de passe n\'a pas été changé', 'C\'est le même que l\'ancien : s\'il a fuité, l\'attaquant le connaît toujours.', ['Recommence avec `passwd` et choisis-en un nouveau.'])
    world.pending = { kind: 'passwd-confirm', label: 'Retape le nouveau mot de passe :', target: pending.target, first: value }
    return { output: [], decode: [], events: [], prompt: { label: 'Retape le nouveau mot de passe :', secret: true } }
  }
  // passwd-confirm
  if (value !== pending.first)
    return errorResult('EMISMATCH', 'Les mots de passe ne correspondent pas', 'Les deux saisies sont différentes : on redemande pour éviter une faute de frappe invisible.', ['Recommence avec `passwd`.'])
  const acc = world.accounts[pending.target]
  if (acc) acc.password = value
  return {
    output: [{ text: `passwd : mot de passe de ${pending.target} mis à jour avec succès`, tone: 'ok' }],
    decode: [],
    events: [{ type: 'passwd', user: pending.target }],
  }
}
