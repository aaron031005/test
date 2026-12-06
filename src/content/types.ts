import type { Objective, World } from '../engine'

/**
 * Modèle de données du contenu pédagogique.
 * Tout le contenu est en TypeScript typé : le moteur et les composants n'en dépendent pas.
 */

export type ScenarioId = 'arbre' | 'coffre' | 'partage' | 'recherche' | 'journal' | 'processus' | 'incident'

export interface ScenarioObjective {
  id: string
  /** Quoi faire — sans donner la commande */
  goal: string
  /** Pourquoi c'est utile / ce que ça enseigne */
  why: string
  /** Indices progressifs : 1 l'idée, 2 l'outil, 3 la forme exacte avec des trous (___) */
  hints: [idea: string, tool: string, shape: string]
  check: Objective
  xp: number
}

export interface Scenario {
  id: ScenarioId
  title: string
  /** Texte de mission affiché au début du défi */
  brief: string
  /** Fabrique un monde neuf (appelée à chaque démarrage / recommencement) */
  world: () => World
  objectives: ScenarioObjective[]
  /**
   * Suite de lignes qui résout le scénario de bout en bout.
   * Utilisée UNIQUEMENT par les tests (Vitest + Playwright) pour garantir l'absence d'impasse.
   * Jamais affichée à l'élève.
   */
  solution: string[]
  /** Commandes débloquées pendant ce scénario */
  allowed: readonly string[]
}

/* ---------- Leçons (rempli au jalon M3) ---------- */

export type CalloutKind = 'retenir' | 'piege' | 'attaquant' | 'defenseur' | 'simplifie'

export interface CourseCard {
  title: string
  body: string
  analogy?: string
  callouts?: { kind: CalloutKind; text: string }[]
}

export interface GuidedStep {
  before: string
  command: string
  expect: Objective
  after: string
}

export interface QuizOption {
  text: string
  correct: boolean
  /** Explication affichée pour CETTE option, juste ou fausse */
  why: string
}

export interface QuizQuestion {
  id: string
  q: string
  options: QuizOption[]
}

export type AttackStep = 'trouver' | 'exploiter' | 'comprendre' | 'reparer' | 'verifier'

export interface Lesson {
  id: string
  world: number
  order: number
  title: string
  minutes: number
  unlocks: readonly string[]
  terms: readonly string[]
  course: CourseCard[]
  guided: { scenario: ScenarioId; steps: GuidedStep[] }
  challenge: { scenario: ScenarioId; attackCycle?: AttackStep[] }
  quiz: [QuizQuestion, QuizQuestion, QuizQuestion]
  recap: { learned: string[]; realLife: string; teaser: string }
  boss?: { methodOrder: string[]; countdownSec: number; timeline: { at: number; text: string }[] }
}

export interface WorldMeta {
  id: number
  title: string
  tagline: string
  program: string[]
  available: boolean
}
