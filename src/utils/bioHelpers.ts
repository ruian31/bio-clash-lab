import type { BioMistake, BioSettings, DnaRule, ImmuneQuestion } from '../types/bio';

const SETTINGS_KEY = 'bio-clash-lab-settings-v1';
const CUSTOM_Q_KEY = 'bio-clash-lab-custom-q-v1';

export const DEFAULT_BIO_SETTINGS: BioSettings = {
  mode: 'anatomy',
  stage: 'junior',
  playerCount: '2p',
  difficulty: 'normal',
  diagramId: 'plant-cell',
  sortDeckId: 'junior-cell-compare',
  chainId: 'junior-food-chain',
  dnaRule: 'replication',
  bossHp: 2400,
  roundDurationSec: 60,
  bgmEnabled: true,
  sfxEnabled: true,
};

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function addBioMistake(
  list: BioMistake[],
  entry: Omit<BioMistake, 'count'>
): BioMistake[] {
  const idx = list.findIndex((m) => m.id === entry.id);
  if (idx >= 0) {
    const next = [...list];
    next[idx] = { ...next[idx], player: entry.player, count: next[idx].count + 1 };
    return next.sort((a, b) => b.count - a.count);
  }
  return [...list, { ...entry, count: 1 }];
}

export type BaseLetter = 'A' | 'T' | 'C' | 'G' | 'U';

export function getComplementaryBase(templateBase: 'A' | 'T' | 'C' | 'G', rule: DnaRule): BaseLetter {
  if (templateBase === 'A') return rule === 'transcription' ? 'U' : 'T';
  if (templateBase === 'T') return 'A';
  if (templateBase === 'C') return 'G';
  return 'C';
}

export function generateDnaSequence(length: number): Array<'A' | 'T' | 'C' | 'G'> {
  const bases: Array<'A' | 'T' | 'C' | 'G'> = ['A', 'T', 'C', 'G'];
  const seq: Array<'A' | 'T' | 'C' | 'G'> = [];
  for (let i = 0; i < length; i += 1) {
    // Avoid 3 identical bases in a row for better rhythm feel
    let pick = bases[Math.floor(Math.random() * 4)];
    if (i >= 2 && seq[i - 1] === pick && seq[i - 2] === pick) {
      pick = bases[(bases.indexOf(pick) + 1) % 4];
    }
    seq.push(pick);
  }
  return seq;
}

export function loadBioSettings(): BioSettings {
  if (typeof window === 'undefined') return DEFAULT_BIO_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_BIO_SETTINGS;
    return { ...DEFAULT_BIO_SETTINGS, ...(JSON.parse(raw) as Partial<BioSettings>) };
  } catch {
    return DEFAULT_BIO_SETTINGS;
  }
}

export function saveBioSettings(settings: BioSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function loadCustomQuestions(): ImmuneQuestion[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_Q_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomQuestions(list: ImmuneQuestion[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_Q_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}
