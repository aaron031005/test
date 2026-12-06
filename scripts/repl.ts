/**
 * REPL en ligne de commande pour tester le moteur sans navigateur :
 *   npm run repl -- coffre
 * Tape `:solution` pour rejouer la solution du scénario, `:q` pour quitter.
 */
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { isDone, run, toHistoryEntry, type HistoryEntry } from '../src/engine'
import { SCENARIOS } from '../src/content/world1/scenarios'
import type { ScenarioId } from '../src/content/types'

const id = (process.argv[2] ?? 'arbre') as ScenarioId
const scenario = SCENARIOS[id]
if (!scenario) {
  console.log(`Scénarios : ${Object.keys(SCENARIOS).join(', ')}`)
  process.exit(1)
}
let world = scenario.world()
const history: HistoryEntry[] = []
console.log(`\n=== ${scenario.title} ===\n${scenario.brief}\n`)

function exec(line: string) {
  const wasPrompt = Boolean(world.pending)
  const o = run(world, line, { allowed: scenario.allowed })
  history.push(toHistoryEntry(line, o, wasPrompt))
  world = o.world
  for (const l of o.result.output) console.log(l.text)
  if (o.result.error) console.log(`✕ ${o.result.error}`)
  if (o.result.tip) console.log(`💡 ${o.result.tip.cause}\n   → ${o.result.tip.next.join('\n   → ')}`)
  const done = scenario.objectives.filter((x) => isDone(x.check, history)).length
  console.log(`   [objectifs ${done}/${scenario.objectives.length}]`)
}

const rl = createInterface({ input: stdin, output: stdout })
rl.on('close', () => process.exit(0))
for (;;) {
  const prompt = world.pending ? `${world.pending.label} ` : `${world.user}@${world.hostname}:${world.cwd}$ `
  const line = await rl.question(prompt)
  if (line === ':q') break
  if (line === ':solution') {
    for (const l of scenario.solution) {
      console.log(`> ${l}`)
      exec(l)
    }
    continue
  }
  exec(line)
}
rl.close()
