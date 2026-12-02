import { describe, expect, it } from 'vitest';
import { ANATOMY_DIAGRAMS } from './anatomyData';
import { SORT_DECKS } from './sortData';
import { CHAIN_TOPICS } from './chainData';
import { IMMUNE_QUESTIONS, parseCustomBioQuestions } from './immuneData';
import { addBioMistake, generateDnaSequence, getComplementaryBase } from '../utils/bioHelpers';

describe('Biology curriculum datasets integrity', () => {
  it('provides 3 anatomy diagrams with unique hotspots and complete clues', () => {
    expect(ANATOMY_DIAGRAMS).toHaveLength(3);
    for (const diagram of ANATOMY_DIAGRAMS) {
      expect(diagram.hotspots.length).toBeGreaterThanOrEqual(7);
      const ids = new Set(diagram.hotspots.map((h) => h.id));
      expect(ids.size).toBe(diagram.hotspots.length);
      for (const h of diagram.hotspots) {
        expect(h.juniorClue.length).toBeGreaterThan(5);
        expect(h.seniorClue.length).toBeGreaterThan(5);
        expect(h.explanation.length).toBeGreaterThan(5);
      }
    }
  });

  it('provides 6 balanced Bio Sort decks covering both junior and senior stages', () => {
    expect(SORT_DECKS).toHaveLength(6);
    expect(SORT_DECKS.filter((d) => d.stage === 'junior')).toHaveLength(3);
    expect(SORT_DECKS.filter((d) => d.stage === 'senior')).toHaveLength(3);
    for (const deck of SORT_DECKS) {
      expect(deck.items.length).toBeGreaterThanOrEqual(10);
      const leftCount = deck.items.filter((i) => i.side === 'left').length;
      const rightCount = deck.items.filter((i) => i.side === 'right').length;
      expect(leftCount).toBeGreaterThanOrEqual(4);
      expect(rightCount).toBeGreaterThanOrEqual(4);
      for (const item of deck.items) {
        expect(item.explanation.length).toBeGreaterThan(5);
      }
    }
  });

  it('provides 6 Bio Chain pathways with 5 ordered steps each', () => {
    expect(CHAIN_TOPICS).toHaveLength(6);
    for (const topic of CHAIN_TOPICS) {
      expect(topic.steps).toHaveLength(5);
      expect(topic.summary.length).toBeGreaterThan(10);
    }
  });

  it('provides 44 Immune Defense questions with 4 unique options and exact answer match', () => {
    expect(IMMUNE_QUESTIONS).toHaveLength(44);
    expect(IMMUNE_QUESTIONS.filter((q) => q.stage === 'junior')).toHaveLength(22);
    expect(IMMUNE_QUESTIONS.filter((q) => q.stage === 'senior')).toHaveLength(22);
    for (const q of IMMUNE_QUESTIONS) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.answer);
      expect(q.explanation.length).toBeGreaterThan(5);
    }
  });

  it('parses custom pipe-separated biology questions cleanly', () => {
    const raw = `
# 注释
人体最大的消化腺是？ | 肝脏 | 胰腺 | 胃腺 | 唾液腺 | 肝脏分泌胆汁，是人体最大的消化腺。
植物吸收水分的主要部位是？｜根尖成熟区｜分生区｜伸长区｜根冠｜成熟区生有大量根毛。
`;
    const parsed = parseCustomBioQuestions(raw, 'junior');
    expect(parsed).toHaveLength(2);
    expect(parsed[0].answer).toBe('肝脏');
    expect(parsed[1].answer).toBe('根尖成熟区');
  });

  it('computes accurate DNA replication & transcription base complements and aggregates mistakes', () => {
    expect(getComplementaryBase('A', 'replication')).toBe('T');
    expect(getComplementaryBase('A', 'transcription')).toBe('U');
    expect(getComplementaryBase('T', 'transcription')).toBe('A');
    expect(getComplementaryBase('C', 'replication')).toBe('G');
    expect(getComplementaryBase('G', 'transcription')).toBe('C');

    const seq = generateDnaSequence(24);
    expect(seq).toHaveLength(24);

    let mistakes = addBioMistake([], {
      id: 'm1',
      prompt: '酵母菌',
      correctAnswer: '真核生物',
      explanation: '酵母菌是单细胞真菌',
      player: 'P1',
    });
    mistakes = addBioMistake(mistakes, {
      id: 'm1',
      prompt: '酵母菌',
      correctAnswer: '真核生物',
      explanation: '酵母菌是单细胞真菌',
      player: 'P2',
    });
    expect(mistakes[0].count).toBe(2);
  });
});
