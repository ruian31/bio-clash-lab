export type BioMode = 'anatomy' | 'sort' | 'chain' | 'immune' | 'dna';

export type BioStage = 'junior' | 'senior';

export type PlayerCount = '1p' | '2p';

export type BioDifficulty = 'normal' | 'hard';

export type DnaRule = 'replication' | 'transcription';

export interface AnatomyHotspot {
  id: string;
  name: string;
  juniorClue: string;
  seniorClue: string;
  explanation: string;
  /** Normalized focus coordinates inside SVG viewBox (0..100) for reticle & popup */
  cx: number;
  cy: number;
  color: string;
}

export interface AnatomyDiagram {
  id: 'plant-cell' | 'animal-cell' | 'human-heart';
  title: string;
  shortTitle: string;
  stages: BioStage[];
  description: string;
  hotspots: AnatomyHotspot[];
}

export interface SortItem {
  id: string;
  label: string;
  sublabel?: string;
  side: 'left' | 'right';
  explanation: string;
}

export interface SortDeck {
  id: string;
  title: string;
  stage: BioStage;
  leftBucket: { title: string; subtitle: string; color: string };
  rightBucket: { title: string; subtitle: string; color: string };
  items: SortItem[];
}

export interface ChainStep {
  id: string;
  label: string;
  detail: string;
}

export interface ChainTopic {
  id: string;
  title: string;
  stage: BioStage;
  category: string;
  summary: string;
  steps: ChainStep[];
}

export interface ImmuneQuestion {
  id: string;
  stage: BioStage;
  topic: string;
  question: string;
  options: [string, string, string, string];
  answer: string;
  explanation: string;
}

export interface BioMistake {
  id: string;
  prompt: string;
  correctAnswer: string;
  explanation: string;
  player: 'P1' | 'P2';
  count: number;
}

export interface BioMatchResult {
  mode: BioMode;
  playerCount: PlayerCount;
  winner: 'P1' | 'P2' | 'TEAM_WIN' | 'TEAM_LOSE' | 'DRAW';
  headline: string;
  subline: string;
  p1Score: number;
  p2Score: number;
  p1MaxCombo: number;
  p2MaxCombo: number;
  p1Correct: number;
  p2Correct: number;
  p1Wrong: number;
  p2Wrong: number;
  durationSec: number;
  mistakes: BioMistake[];
}

export interface BioSettings {
  mode: BioMode;
  stage: BioStage;
  playerCount: PlayerCount;
  difficulty: BioDifficulty;
  diagramId: AnatomyDiagram['id'];
  sortDeckId: string;
  chainId: string;
  dnaRule: DnaRule;
  bossHp: number;
  roundDurationSec: number;
  bgmEnabled: boolean;
  sfxEnabled: boolean;
}
