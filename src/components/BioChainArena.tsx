import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Volume2, VolumeX } from 'lucide-react';
import { CHAIN_TOPICS } from '../data/chainData';
import type { BioMatchResult, BioMistake, BioSettings, ChainStep, ChainTopic } from '../types/bio';
import { addBioMistake, shuffleArray } from '../utils/bioHelpers';
import { bioSound } from '../audio/bioSound';
import { BioResultModal } from './BioResultModal';
import '../styles/lab-arenas.css';

interface BioChainArenaProps {
  settings: BioSettings;
  onExit: () => void;
  onToggleBgm: () => void;
}

interface ChainLaneState {
  topicIdx: number;
  filledCount: number;
  pool: ChainStep[];
  score: number;
  combo: number;
  maxCombo: number;
  correct: number;
  wrong: number;
  completedChains: number;
  wrongStepId: string | null;
  statusBanner: { ok: boolean; text: string } | null;
  transitioning: boolean;
}

function makePool(topic: ChainTopic): ChainStep[] {
  // Ensure shuffled pool is not already in exact sorted order
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const shuffled = shuffleArray(topic.steps);
    if (shuffled.some((s, idx) => s.id !== topic.steps[idx].id)) {
      return shuffled;
    }
  }
  return shuffleArray(topic.steps);
}

function createInitialLane(topics: ChainTopic[]): ChainLaneState {
  return {
    topicIdx: 0,
    filledCount: 0,
    pool: makePool(topics[0]),
    score: 0,
    combo: 0,
    maxCombo: 0,
    correct: 0,
    wrong: 0,
    completedChains: 0,
    wrongStepId: null,
    statusBanner: null,
    transitioning: false,
  };
}

export function BioChainArena({ settings, onExit, onToggleBgm }: BioChainArenaProps) {
  const isSolo = settings.playerCount === '1p';

  const stageTopics = useMemo(() => {
    const selected = CHAIN_TOPICS.find((t) => t.id === settings.chainId);
    const sameStage = CHAIN_TOPICS.filter((t) => t.stage === settings.stage);
    const baseList = sameStage.length > 0 ? sameStage : CHAIN_TOPICS;
    if (!selected) return baseList;
    const rest = baseList.filter((t) => t.id !== selected.id);
    return [selected, ...rest];
  }, [settings.chainId, settings.stage]);

  const startTimeRef = useRef(Date.now());
  const endedRef = useRef(false);
  const mistakesRef = useRef<BioMistake[]>([]);
  const timersRef = useRef<number[]>([]);

  const [timeLeft, setTimeLeft] = useState(settings.roundDurationSec);
  const [p1, setP1] = useState<ChainLaneState>(() => createInitialLane(stageTopics));
  const [p2, setP2] = useState<ChainLaneState>(() => createInitialLane(stageTopics));
  const [result, setResult] = useState<BioMatchResult | null>(null);

  const p1Ref = useRef(p1);
  const p2Ref = useRef(p2);
  p1Ref.current = p1;
  p2Ref.current = p2;

  const clearScheduled = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const finishGame = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    clearScheduled();
    bioSound.stopBgm();
    bioSound.playVictory();
    const s1 = p1Ref.current;
    const s2 = p2Ref.current;
    const winner: BioMatchResult['winner'] = isSolo
      ? 'P1'
      : s1.score > s2.score
      ? 'P1'
      : s2.score > s1.score
      ? 'P2'
      : 'DRAW';

    setResult({
      mode: 'chain',
      playerCount: settings.playerCount,
      winner,
      headline: isSolo
        ? `通路拼装完成 · 贯通 ${s1.completedChains} 条通路!`
        : winner === 'P1'
        ? `P1 珊瑚队胜出 · 贯通 ${s1.completedChains} 条通路!`
        : winner === 'P2'
        ? `P2 翡翠队胜出 · 贯通 ${s2.completedChains} 条通路!`
        : '通路大师 · 并列第一!',
      subline: `${settings.stage === 'junior' ? '初中生物核心通路' : '高中生物核心通路'} · ${
        settings.difficulty === 'hard' ? '困难模式（隐藏提示）' : '标准模式'
      }`,
      p1Score: s1.score,
      p2Score: s2.score,
      p1MaxCombo: s1.maxCombo,
      p2MaxCombo: s2.maxCombo,
      p1Correct: s1.correct,
      p2Correct: s2.correct,
      p1Wrong: s1.wrong,
      p2Wrong: s2.wrong,
      durationSec: Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)),
      mistakes: [...mistakesRef.current],
    });
  }, [clearScheduled, isSolo, settings.difficulty, settings.playerCount, settings.stage]);

  useEffect(() => {
    bioSound.configure({ sfxEnabled: settings.sfxEnabled, bgmEnabled: settings.bgmEnabled });
    if (settings.bgmEnabled) bioSound.startBgm();
    return () => {
      bioSound.stopBgm();
      clearScheduled();
    };
  }, [clearScheduled, settings.bgmEnabled, settings.sfxEnabled]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (endedRef.current) return;
      setTimeLeft((prev) => {
        if (prev <= 1) {
          finishGame();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [finishGame]);

  const handlePickStep = useCallback(
    (player: 'P1' | 'P2', step: ChainStep) => {
      if (endedRef.current) return;
      bioSound.unlock();

      const setter = player === 'P1' ? setP1 : setP2;
      let justCompletedTopic: ChainTopic | null = null;

      setter((prev) => {
        if (prev.transitioning) return prev;
        const topic = stageTopics[prev.topicIdx % stageTopics.length];
        const expected = topic.steps[prev.filledCount];
        if (!expected) return prev;

        // Ignore clicking already placed steps
        const alreadyPlaced = topic.steps
          .slice(0, prev.filledCount)
          .some((placed) => placed.id === step.id);
        if (alreadyPlaced) return prev;

        if (step.id === expected.id) {
          const nextFilled = prev.filledCount + 1;
          const nextCombo = prev.combo + 1;
          const nextMaxCombo = Math.max(prev.maxCombo, nextCombo);
          const finishedChain = nextFilled >= topic.steps.length;
          const pts = 110 + Math.min(nextCombo, 10) * 15 + (finishedChain ? 250 : 0);

          if (finishedChain) {
            bioSound.playBurst();
            justCompletedTopic = topic;
          } else {
            bioSound.playPing(nextCombo);
          }

          return {
            ...prev,
            filledCount: nextFilled,
            score: prev.score + pts,
            combo: nextCombo,
            maxCombo: nextMaxCombo,
            correct: prev.correct + 1,
            completedChains: prev.completedChains + (finishedChain ? 1 : 0),
            wrongStepId: null,
            transitioning: finishedChain,
            statusBanner: finishedChain
              ? { ok: true, text: `⚡ 通路贯通 +250！${topic.summary}` }
              : { ok: true, text: `✓ 第 ${nextFilled} 步已锁定：${expected.label}（${expected.detail}）` },
          };
        }

        // Wrong order click
        bioSound.playWrong();
        mistakesRef.current = addBioMistake(mistakesRef.current, {
          id: `chain-${topic.id}-step-${prev.filledCount}`,
          prompt: `${topic.title} · 第 ${prev.filledCount + 1} 步`,
          correctAnswer: `${expected.label}（${expected.detail}）`,
          explanation: topic.summary,
          player,
        });

        const penalty = settings.difficulty === 'hard' ? 40 : 15;
        return {
          ...prev,
          score: Math.max(0, prev.score - penalty),
          combo: 0,
          wrong: prev.wrong + 1,
          wrongStepId: step.id,
          statusBanner: {
            ok: false,
            text: `✗ 顺序有误！第 ${prev.filledCount + 1} 步应先执行【${expected.label}】`,
          },
        };
      });

      if (justCompletedTopic) {
        const tid = window.setTimeout(() => {
          if (endedRef.current) return;
          setter((prev) => {
            const nextIdx = (prev.topicIdx + 1) % stageTopics.length;
            const nextTopic = stageTopics[nextIdx];
            return {
              ...prev,
              topicIdx: nextIdx,
              filledCount: 0,
              pool: makePool(nextTopic),
              wrongStepId: null,
              transitioning: false,
              statusBanner: null,
            };
          });
        }, 1450);
        timersRef.current.push(tid);
      }
    },
    [settings.difficulty, stageTopics],
  );

  // Solo keyboard shortcuts 1-5
  useEffect(() => {
    if (!isSolo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (endedRef.current) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < p1Ref.current.pool.length) {
        handlePickStep('P1', p1Ref.current.pool[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePickStep, isSolo]);

  const handleRestart = () => {
    clearScheduled();
    endedRef.current = false;
    startTimeRef.current = Date.now();
    mistakesRef.current = [];
    setTimeLeft(settings.roundDurationSec);
    setP1(createInitialLane(stageTopics));
    setP2(createInitialLane(stageTopics));
    setResult(null);
    if (settings.bgmEnabled) bioSound.startBgm();
  };

  const renderLane = (player: 'P1' | 'P2', lane: ChainLaneState) => {
    const topic = stageTopics[lane.topicIdx % stageTopics.length];
    const isP1 = player === 'P1';
    const placedIds = new Set(topic.steps.slice(0, lane.filledCount).map((s) => s.id));

    return (
      <section
        className="chain-lane"
        style={{
          borderColor: isP1 ? 'rgba(255, 92, 138, 0.34)' : 'rgba(0, 245, 160, 0.34)',
        }}
      >
        {/* Lane header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.75rem',
                fontWeight: 800,
                padding: '2px 9px',
                borderRadius: 999,
                background: isP1 ? 'var(--p1-soft)' : 'var(--p2-soft)',
                color: isP1 ? '#ff99b8' : '#8affd4',
                marginRight: 8,
              }}
            >
              {isSolo ? '1P 通路实验室' : `${player} ${isP1 ? '珊瑚队' : '翡翠队'}`}
            </span>
            <span style={{ fontSize: '1.05rem', fontWeight: 900, color: '#fff' }}>
              {topic.title}
            </span>
          </div>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.8rem',
              color: 'var(--bio-gold)',
              whiteSpace: 'nowrap',
            }}
          >
            已贯通 {lane.completedChains} 条
          </span>
        </div>

        {/* Bioluminescent Ordered Conduit (Steps 1..5) */}
        <div className="chain-conduit">
          {topic.steps.map((step, idx) => {
            const filled = idx < lane.filledCount;
            const isNext = idx === lane.filledCount && !lane.transitioning;
            return (
              <div
                key={step.id}
                className={`chain-slot ${filled ? 'filled' : isNext ? 'next-target' : ''}`}
              >
                <span className="chain-step-num">{filled ? <CheckCircle2 size={16} /> : idx + 1}</span>
                {filled ? (
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                    <strong style={{ color: '#d8fff0', fontSize: '0.98rem' }}>{step.label}</strong>
                    <span style={{ color: 'var(--text-sub)', fontSize: '0.8rem' }}>{step.detail}</span>
                  </div>
                ) : (
                  <span
                    style={{
                      color: isNext ? 'var(--bio-gold)' : 'var(--text-muted)',
                      fontSize: '0.88rem',
                      fontWeight: isNext ? 800 : 600,
                    }}
                  >
                    {isNext ? `▶ 请从下方点击第 ${idx + 1} 步节点…` : `等待第 ${idx + 1} 步解锁`}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Feedback / Summary Banner */}
        <div
          className={`sort-explanation-box ${
            lane.statusBanner ? (lane.statusBanner.ok ? 'ok' : 'err') : 'idle'
          }`}
          style={{ width: '100%', minHeight: 44 }}
        >
          {lane.statusBanner
            ? lane.statusBanner.text
            : `按教材生命过程先后顺序，依次点亮全部 ${topic.steps.length} 个通路节点`}
        </div>

        {/* Shuffled Step Capsules */}
        <div className="chain-pool-grid">
          {lane.pool.map((step, idx) => {
            const used = placedIds.has(step.id);
            const isWrong = lane.wrongStepId === step.id;
            return (
              <button
                key={step.id}
                type="button"
                className="chain-node-btn"
                disabled={used || lane.transitioning}
                style={{
                  borderColor: isWrong ? 'var(--bio-coral)' : undefined,
                  background: isWrong ? 'rgba(255, 77, 109, 0.24)' : undefined,
                }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handlePickStep(player, step);
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {isSolo && (
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.72rem',
                        padding: '1px 6px',
                        borderRadius: 5,
                        background: 'rgba(255,255,255,0.1)',
                        color: 'var(--bio-cyan)',
                      }}
                    >
                      {idx + 1}
                    </span>
                  )}
                  <span style={{ fontWeight: 900, fontSize: '0.96rem', color: '#fff' }}>
                    {step.label}
                  </span>
                </div>
                {settings.difficulty === 'normal' && (
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-sub)', marginTop: 4 }}>
                    {step.detail}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="arena-shell">
      <header className="arena-topbar">
        <div className="topbar-side">
          <button type="button" className="icon-chip" onClick={onExit}>
            <ArrowLeft size={15} /> 大厅
          </button>
          <div className="score-pill p1">
            <span>{isSolo ? '1P' : 'P1'}</span>
            <span>{p1.score}</span>
            {p1.combo >= 2 && (
              <span style={{ fontSize: '0.82rem', color: 'var(--bio-gold)' }}>×{p1.combo}</span>
            )}
          </div>
        </div>

        <div className="prompt-center-box">
          <div className="prompt-sub-row">
            <span>⛓️ 生命通路拼装</span>
            <span>{settings.stage === 'junior' ? '初中生物' : '高中生物'}</span>
            <span style={{ color: timeLeft <= 10 ? '#ff6b8a' : '#ffd166', fontWeight: 900 }}>
              ⏱ {timeLeft}s
            </span>
          </div>
          <div className="prompt-main-text">
            按正确生命过程顺序依次点亮 1 → 5 号荧光通路
          </div>
        </div>

        <div className="topbar-side right">
          {!isSolo && (
            <div className="score-pill p2">
              {p2.combo >= 2 && (
                <span style={{ fontSize: '0.82rem', color: 'var(--bio-gold)' }}>×{p2.combo}</span>
              )}
              <span>{p2.score}</span>
              <span>P2</span>
            </div>
          )}
          <button
            type="button"
            className={`icon-chip ${settings.bgmEnabled ? 'active' : ''}`}
            onClick={onToggleBgm}
          >
            {settings.bgmEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
        </div>
      </header>

      <main className={`chain-stage ${isSolo ? 'solo' : ''}`}>
        {renderLane('P1', p1)}
        {!isSolo && renderLane('P2', p2)}
      </main>

      {result && <BioResultModal result={result} onRematch={handleRestart} onBackLobby={onExit} />}
    </div>
  );
}
