import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { SORT_DECKS } from '../data/sortData';
import type { BioMatchResult, BioMistake, BioSettings, SortItem } from '../types/bio';
import { addBioMistake, shuffleArray } from '../utils/bioHelpers';
import { bioSound } from '../audio/bioSound';
import { BioResultModal } from './BioResultModal';
import '../styles/lab-arenas.css';

interface BioSortArenaProps {
  settings: BioSettings;
  onExit: () => void;
  onToggleBgm: () => void;
}

interface LaneRuntime {
  queue: SortItem[];
  index: number;
  score: number;
  combo: number;
  maxCombo: number;
  correct: number;
  wrong: number;
  feedback: { ok: boolean; text: string } | null;
  flyDir: 'left' | 'right' | null;
}

interface DragState {
  pointerId: number | null;
  startX: number;
  dx: number;
}

function createInitialLane(items: SortItem[]): LaneRuntime {
  return {
    queue: shuffleArray(items),
    index: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    correct: 0,
    wrong: 0,
    feedback: null,
    flyDir: null,
  };
}

export function BioSortArena({ settings, onExit, onToggleBgm }: BioSortArenaProps) {
  const isSolo = settings.playerCount === '1p';
  const deck =
    SORT_DECKS.find((d) => d.id === settings.sortDeckId) ??
    SORT_DECKS.find((d) => d.stage === settings.stage) ??
    SORT_DECKS[0];

  const startTimeRef = useRef(Date.now());
  const endedRef = useRef(false);
  const mistakesRef = useRef<BioMistake[]>([]);

  const [timeLeft, setTimeLeft] = useState(settings.roundDurationSec);
  const [p1, setP1] = useState<LaneRuntime>(() => createInitialLane(deck.items));
  const [p2, setP2] = useState<LaneRuntime>(() => createInitialLane(deck.items));
  const [p1Drag, setP1Drag] = useState<DragState>({ pointerId: null, startX: 0, dx: 0 });
  const [p2Drag, setP2Drag] = useState<DragState>({ pointerId: null, startX: 0, dx: 0 });
  const [result, setResult] = useState<BioMatchResult | null>(null);

  const p1Ref = useRef(p1);
  const p2Ref = useRef(p2);
  p1Ref.current = p1;
  p2Ref.current = p2;

  const finishGame = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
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
      mode: 'sort',
      playerCount: settings.playerCount,
      winner,
      headline: isSolo
        ? `分拣挑战完成 · 得分 ${s1.score}!`
        : winner === 'P1'
        ? 'P1 珊瑚荧光队 · 极速分拣胜出!'
        : winner === 'P2'
        ? 'P2 翡翠荧光队 · 极速分拣胜出!'
        : '分拣双雄 · 势均力敌!',
      subline: `${deck.title} · ${deck.stage === 'junior' ? '初中生物' : '高中生物'}`,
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
  }, [deck.stage, deck.title, isSolo, settings.playerCount]);

  useEffect(() => {
    bioSound.configure({ sfxEnabled: settings.sfxEnabled, bgmEnabled: settings.bgmEnabled });
    if (settings.bgmEnabled) bioSound.startBgm();
    return () => bioSound.stopBgm();
  }, [settings.bgmEnabled, settings.sfxEnabled]);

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

  const submitChoice = useCallback(
    (player: 'P1' | 'P2', side: 'left' | 'right') => {
      if (endedRef.current) return;
      bioSound.unlock();

      const setter = player === 'P1' ? setP1 : setP2;
      setter((prev) => {
        const current = prev.queue[prev.index];
        if (!current) return prev;
        const ok = current.side === side;
        bioSound.playSwipe(ok);

        const nextCombo = ok ? prev.combo + 1 : 0;
        const nextMaxCombo = Math.max(prev.maxCombo, nextCombo);
        const delta = ok ? 100 + Math.min(nextCombo, 10) * 15 : settings.difficulty === 'hard' ? -50 : -20;
        const nextScore = Math.max(0, prev.score + delta);

        const targetBucketTitle =
          current.side === 'left' ? deck.leftBucket.title : deck.rightBucket.title;

        if (!ok) {
          mistakesRef.current = addBioMistake(mistakesRef.current, {
            id: `sort-${deck.id}-${current.id}`,
            prompt: `${deck.title}：${current.label}`,
            correctAnswer: targetBucketTitle,
            explanation: current.explanation,
            player,
          });
        }

        let nextQueue = prev.queue;
        let nextIndex = prev.index + 1;
        if (nextIndex >= nextQueue.length) {
          nextQueue = shuffleArray(deck.items);
          nextIndex = 0;
        }

        return {
          queue: nextQueue,
          index: nextIndex,
          score: nextScore,
          combo: nextCombo,
          maxCombo: nextMaxCombo,
          correct: prev.correct + (ok ? 1 : 0),
          wrong: prev.wrong + (ok ? 0 : 1),
          feedback: {
            ok,
            text: ok
              ? `✓ ${current.label} → ${targetBucketTitle}｜${current.explanation}`
              : `✗ ${current.label} 应归入【${targetBucketTitle}】｜${current.explanation}`,
          },
          flyDir: side,
        };
      });
    },
    [deck, settings.difficulty],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (endedRef.current) return;
      const key = e.key.toLowerCase();
      if (key === 'a') {
        submitChoice('P1', 'left');
      } else if (key === 'd') {
        submitChoice('P1', 'right');
      } else if (isSolo && e.key === 'ArrowLeft') {
        submitChoice('P1', 'left');
      } else if (isSolo && e.key === 'ArrowRight') {
        submitChoice('P1', 'right');
      } else if (!isSolo && (key === 'j' || e.key === 'ArrowLeft')) {
        submitChoice('P2', 'left');
      } else if (!isSolo && (key === 'l' || e.key === 'ArrowRight')) {
        submitChoice('P2', 'right');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSolo, submitChoice]);

  const handleRestart = () => {
    endedRef.current = false;
    startTimeRef.current = Date.now();
    mistakesRef.current = [];
    setTimeLeft(settings.roundDurationSec);
    setP1(createInitialLane(deck.items));
    setP2(createInitialLane(deck.items));
    setP1Drag({ pointerId: null, startX: 0, dx: 0 });
    setP2Drag({ pointerId: null, startX: 0, dx: 0 });
    setResult(null);
    if (settings.bgmEnabled) bioSound.startBgm();
  };

  const renderLane = (
    player: 'P1' | 'P2',
    lane: LaneRuntime,
    drag: DragState,
    setDrag: React.Dispatch<React.SetStateAction<DragState>>,
  ) => {
    const current = lane.queue[lane.index] ?? deck.items[0];
    const dragHint = drag.dx < -38 ? 'left' : drag.dx > 38 ? 'right' : null;
    const isP1 = player === 'P1';
    const keyHintLeft = isP1 ? 'A' : 'J / ←';
    const keyHintRight = isP1 ? 'D' : 'L / →';

    return (
      <div
        className="sort-lane"
        style={{
          borderColor: isP1 ? 'rgba(255, 92, 138, 0.34)' : 'rgba(0, 245, 160, 0.34)',
        }}
      >
        {/* Left Bucket */}
        <button
          type="button"
          className="sort-bucket"
          style={{
            borderColor: deck.leftBucket.color,
            boxShadow:
              dragHint === 'left'
                ? `0 0 32px ${deck.leftBucket.color}`
                : `0 0 12px ${deck.leftBucket.color}33`,
            background:
              dragHint === 'left'
                ? `${deck.leftBucket.color}2e`
                : 'rgba(8, 18, 30, 0.9)',
            transform: dragHint === 'left' ? 'scale(1.04)' : undefined,
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            submitChoice(player, 'left');
          }}
        >
          <span style={{ fontSize: '1.35rem', color: deck.leftBucket.color, fontWeight: 900 }}>
            ⬅
          </span>
          <span className="sort-bucket-title" style={{ color: deck.leftBucket.color }}>
            {deck.leftBucket.title}
          </span>
          <span className="sort-bucket-sub">{deck.leftBucket.subtitle}</span>
          <span
            style={{
              marginTop: 6,
              fontFamily: 'var(--font-mono)',
              fontSize: '0.72rem',
              padding: '2px 8px',
              borderRadius: 6,
              background: 'rgba(255,255,255,0.08)',
              color: 'var(--text-muted)',
            }}
          >
            {isSolo ? 'A / ←' : keyHintLeft}
          </span>
        </button>

        {/* Center Draggable Specimen Card */}
        <div className="sort-center-col">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '94%',
              fontSize: '0.82rem',
              fontFamily: 'var(--font-mono)',
              color: isP1 ? '#ff99b8' : '#8affd4',
            }}
          >
            <span>
              {isSolo ? '1P 样本分拣台' : `${player} ${isP1 ? '珊瑚队' : '翡翠队'}`}
            </span>
            <span>
              已分拣 {lane.correct + lane.wrong} · 连击 ×{lane.combo}
            </span>
          </div>

          <div
            key={`${player}-${lane.correct + lane.wrong}-${current.id}`}
            className="sort-card"
            style={{
              transform: `translateX(${drag.dx}px) rotate(${drag.dx * 0.06}deg)`,
              borderColor:
                dragHint === 'left'
                  ? deck.leftBucket.color
                  : dragHint === 'right'
                  ? deck.rightBucket.color
                  : 'rgba(0, 217, 255, 0.52)',
              boxShadow:
                dragHint === 'left'
                  ? `0 0 32px ${deck.leftBucket.color}66`
                  : dragHint === 'right'
                  ? `0 0 32px ${deck.rightBucket.color}66`
                  : undefined,
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDrag({ pointerId: e.pointerId, startX: e.clientX, dx: 0 });
            }}
            onPointerMove={(e) => {
              if (drag.pointerId !== e.pointerId) return;
              const dx = Math.max(-135, Math.min(135, e.clientX - drag.startX));
              setDrag((prev) => ({ ...prev, dx }));
            }}
            onPointerUp={(e) => {
              if (drag.pointerId !== e.pointerId) return;
              const finalDx = e.clientX - drag.startX;
              setDrag({ pointerId: null, startX: 0, dx: 0 });
              if (finalDx <= -55) {
                submitChoice(player, 'left');
              } else if (finalDx >= 55) {
                submitChoice(player, 'right');
              }
            }}
            onPointerCancel={() => setDrag({ pointerId: null, startX: 0, dx: 0 })}
          >
            {current.sublabel && <span className="sort-card-tag">{current.sublabel}</span>}
            <div className="sort-card-label">{current.label}</div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              左右滑动卡片 或 直接点击两侧样本槽
            </div>
          </div>

          <div
            className={`sort-explanation-box ${
              lane.feedback ? (lane.feedback.ok ? 'ok' : 'err') : 'idle'
            }`}
          >
            {lane.feedback
              ? lane.feedback.text
              : '将中央生物卡片归入左侧或右侧分类槽，实时显示教材一句话解析'}
          </div>
        </div>

        {/* Right Bucket */}
        <button
          type="button"
          className="sort-bucket"
          style={{
            borderColor: deck.rightBucket.color,
            boxShadow:
              dragHint === 'right'
                ? `0 0 32px ${deck.rightBucket.color}`
                : `0 0 12px ${deck.rightBucket.color}33`,
            background:
              dragHint === 'right'
                ? `${deck.rightBucket.color}2e`
                : 'rgba(8, 18, 30, 0.9)',
            transform: dragHint === 'right' ? 'scale(1.04)' : undefined,
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            submitChoice(player, 'right');
          }}
        >
          <span style={{ fontSize: '1.35rem', color: deck.rightBucket.color, fontWeight: 900 }}>
            ➡
          </span>
          <span className="sort-bucket-title" style={{ color: deck.rightBucket.color }}>
            {deck.rightBucket.title}
          </span>
          <span className="sort-bucket-sub">{deck.rightBucket.subtitle}</span>
          <span
            style={{
              marginTop: 6,
              fontFamily: 'var(--font-mono)',
              fontSize: '0.72rem',
              padding: '2px 8px',
              borderRadius: 6,
              background: 'rgba(255,255,255,0.08)',
              color: 'var(--text-muted)',
            }}
          >
            {isSolo ? 'D / →' : keyHintRight}
          </span>
        </button>
      </div>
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
            <span>⚖️ 生物极速分拣</span>
            <span>{deck.stage === 'junior' ? '初中生物' : '高中生物'}</span>
            <span style={{ color: timeLeft <= 10 ? '#ff6b8a' : '#ffd166', fontWeight: 900 }}>
              ⏱ {timeLeft}s
            </span>
          </div>
          <div className="prompt-main-text">{deck.title}</div>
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

      <main className={`sort-stage ${isSolo ? 'solo' : ''}`}>
        {renderLane('P1', p1, p1Drag, setP1Drag)}
        {!isSolo && renderLane('P2', p2, p2Drag, setP2Drag)}
      </main>

      {result && <BioResultModal result={result} onRematch={handleRestart} onBackLobby={onExit} />}
    </div>
  );
}
