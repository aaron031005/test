import type { Scenario, ScenarioId } from '../../types'
import { arbre } from './arbre'
import { coffre } from './coffre'
import { incident } from './incident'
import { journal } from './journal'
import { partage } from './partage'
import { processus } from './processus'
import { recherche } from './recherche'

export const SCENARIOS: Record<ScenarioId, Scenario> = { arbre, coffre, partage, recherche, journal, processus, incident }
