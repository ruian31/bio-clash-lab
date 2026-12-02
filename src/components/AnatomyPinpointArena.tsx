import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Volume2, VolumeX } from 'lucide-react';
import { ANATOMY_DIAGRAMS } from '../data/anatomyData';
import type { AnatomyHotspot, BioMatchResult, BioMistake, BioSettings } from '../types/bio';
import { addBioMistake } from '../utils/bioHelpers';
import { bioSound } from '../audio/bioSound';
import { AnatomySvg } from './AnatomySvg';
import { BioResultModal } from './BioResultModal';
import '../styles/lab-arenas.css';

interface AnatomyPinpointArenaProps {
  settings: BioSettings;
  onExit: () => void;
  onToggleBgm: () => void;
}

interface PaneState {
  highlightId: string | null;
  wrongId: string | null;
  callout?: { name: string; points: number; cx: number; cy: number };
  toast?: { ok: boolean; text: string };
}

export function AnatomyPinpointArena({ settings, onExit, onToggleBgm }: AnatomyPinpointArenaProps) {
  const isSolo = settings.playerCount === '1p';
  const diagram = ANATOMY_DIAGRAMS.find((d) => d.id === settings.diagramId) ?? ANATOMY_DIAGRAMS[0];

  const startTimeRef = useRef(Date.now());
  const lastHotspotIdRef = useRef<string | null>(null);
  const roundClaimedRef = useRef(false);
  const endedRef = useRef(false);

  const pickNextHotspot = useCallback((): AnatomyHotspot => {
    const candidates = diagram.hotspots.filter((h) => h.id !== lastHotspotIdRef.current);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? diagram.hotspots[0];
    lastHotspotIdRef.current = chosen.id;
    return chosen;
  }, [diagram.hotspots]);

  const [target, setTarget] = useState<AnatomyHotspot>(() => pickNextHotspot());
  const [timeLeft, setTimeLeft] = useState(settings.roundDurationSec);
  const [showNumbers, setShowNumbers] = useState(settings.difficulty === 'normal');
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [p1Combo, setP1Combo] = useState(0);
  const [p2Combo, setP2Combo] = useState(0);
  const [p1Pane, setP1Pane] = useState<PaneState>({ highlightId: null, wrongId: null });
  const [p2Pane, setP2Pane] = useState<PaneState>({ highlightId: null, wrongId: null });
  const [result, setResult] = useState<BioMatchResult | null>(null);

  const statsRef = useRef({
    p1Score: 0,
    p2Score: 0,
    p1Combo: 0,
    p2Combo: 0,
    p1MaxCombo: 0,
    p2MaxCombo: 0,
    p1Correct: 0,
    p2Correct: 0,
    p1Wrong: 0,
    p2Wrong: 0,
    mistakes: [] as BioMistake[],
  });

  const finishGame = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    bioSound.stopBgm();
    bioSound.playVictory();
    const s = statsRef.current;
    const winner: BioMatchResult['winner'] = isSolo
      ? 'P1'
      : s.p1Score > s.p2Score
      ? 'P1'
      : s.p2Score > s.p1Score
      ? 'P2'
      : 'DRAW';

    setResult({
      mode: 'anatomy',
      playerCount: settings.playerCount,
      winner,
      headline: isSolo
        ? `识图定位完成 · 得分 ${s.p1Score}!`
        : winner === 'P1'
        ? 'P1 珊瑚荧光队 · 识图制胜!'
        : winner === 'P2'
        ? 'P2 翡翠荧光队 · 识图制胜!'
        : '势均力敌 · 平分秋色!',
      subline: `${diagram.title} · ${settings.stage === 'junior' ? '初中生物' : '高中生物'}`,
      p1Score: s.p1Score,
      p2Score: s.p2Score,
      p1MaxCombo: s.p1MaxCombo,
      p2MaxCombo: s.p2MaxCombo,
      p1Correct: s.p1Correct,
      p2Correct: s.p2Correct,
      p1Wrong: s.p1Wrong,
      p2Wrong: s.p2Wrong,
      durationSec: Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)),
      mistakes: s.mistakes,
    });
  }, [diagram.title, isSolo, settings.playerCount, settings.stage]);

  useEffect(() => {
    if (settings.bgmEnabled) bioSound.startBgm();
    return () => bioSound.stopBgm();
  }, [settings.bgmEnabled]);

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

  const handlePick = useCallback(
    (player: 'P1' | 'P2', pickedId: string) => {
      if (endedRef.current) return;
      bioSound.unlock();
      const setPane = player === 'P1' ? setP1Pane : setP2Pane;
      const isP1 = player === 'P1';
      const pickedMeta = diagram.hotspots.find((h) => h.id === pickedId);

      if (pickedId === target.id) {
        const nextCombo = (isP1 ? statsRef.current.p1Combo : statsRef.current.p2Combo) + 1;
        const points = roundClaimedRef.current ? 70 : 100 + Math.min(nextCombo, 6) * 20;

        if (isP1) {
          statsRef.current.p1Correct += 1;
          statsRef.current.p1Combo = nextCombo;
          statsRef.current.p1MaxCombo = Math.max(statsRef.current.p1MaxCombo, nextCombo);
          statsRef.current.p1Score += points;
          setP1Score(statsRef.current.p1Score);
          setP1Combo(nextCombo);
        } else {
          statsRef.current.p2Correct += 1;
          statsRef.current.p2Combo = nextCombo;
          statsRef.current.p2MaxCombo = Math.max(statsRef.current.p2MaxCombo, nextCombo);
          statsRef.current.p2Score += points;
          setP2Score(statsRef.current.p2Score);
          setP2Combo(nextCombo);
        }

        bioSound.playPing(nextCombo);
        setPane({
          highlightId: pickedId,
          wrongId: null,
          callout: { name: target.name, points, cx: target.cx, cy: target.cy },
          toast: { ok: true, text: `✓ 定位准确：${target.name}（+${points}）` },
        });

        if (!roundClaimedRef.current) {
          roundClaimedRef.current = true;
          window.setTimeout(() => {
            if (endedRef.current) return;
            roundClaimedRef.current = false;
            setTarget(pickNextHotspot());
            setP1Pane({ highlightId: null, wrongId: null });
            setP2Pane({ highlightId: null, wrongId: null });
          }, 560);
        }
      } else {
        bioSound.playWrong();
        const clueText = settings.stage === 'junior' ? target.juniorClue : target.seniorClue;
        statsRef.current.mistakes = addBioMistake(statsRef.current.mistakes, {
          id: `${diagram.id}-${target.id}`,
          prompt: `${diagram.shortTitle}：${clueText}`,
          correctAnswer: target.name,
          explanation: target.explanation,
          player,
        });

        if (isP1) {
          statsRef.current.p1Wrong += 1;
          statsRef.current.p1Combo = 0;
          setP1Combo(0);
        } else {
          statsRef.current.p2Wrong += 1;
          statsRef.current.p2Combo = 0;
          setP2Combo(0);
        }

        setPane({
          highlightId: null,
          wrongId: pickedId,
          toast: {
            ok: false,
            text: `✗ 刚才拍到的是「${pickedMeta?.name ?? '其他部位'}」，请继续找！`,
          },
        });
        window.setTimeout(() => {
          setPane((prev) => ({ ...prev, wrongId: null }));
        }, 420);
      }
    },
    [diagram.hotspots, diagram.id, diagram.shortTitle, pickNextHotspot, settings.stage, target]
  );

  const handleRematch = useCallback(() => {
    endedRef.current = false;
    roundClaimedRef.current = false;
    startTimeRef.current = Date.now();
    statsRef.current = {
      p1Score: 0,
      p2Score: 0,
      p1Combo: 0,
      p2Combo: 0,
      p1MaxCombo: 0,
      p2MaxCombo: 0,
      p1Correct: 0,
      p2Correct: 0,
      p1Wrong: 0,
      p2Wrong: 0,
      mistakes: [],
    };
    setTimeLeft(settings.roundDurationSec);
    setP1Score(0);
    setP2Score(0);
    setP1Combo(0);
    setP2Combo(0);
    setP1Pane({ highlightId: null, wrongId: null });
    setP2Pane({ highlightId: null, wrongId: null });
    setTarget(pickNextHotspot());
    setResult(null);
    if (settings.bgmEnabled) bioSound.startBgm();
  }, [pickNextHotspot, settings.bgmEnabled, settings.roundDurationSec]);

  const clue = settings.stage === 'junior' ? target.juniorClue : target.seniorClue;
  const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const secs = String(timeLeft % 60).padStart(2, '0');

  return (
    <div className="arena-shell lab-grid-bg">
      <header className="arena-topbar">
        <div className="topbar-side">
          <button type="button" className="icon-chip" onClick={onExit}>
            <ArrowLeft size={14} /> 大厅
          </button>
          <div className="score-pill p1">
            <span>P1</span>
            <span style={{ color: '#fff' }}>{p1Score}</span>
            <span style={{ fontSize: '0.9rem' }}>· ×{p1Combo}</span>
          </div>
        </div>

        <div className="prompt-center-box">
          <div className="prompt-main-text">请拍击定位：{clue}</div>
          <div className="prompt-sub-row">
            <span>{diagram.title}</span>
            <span>⏱ {mins}:{secs}</span>
          </div>
        </div>

        <div className="topbar-side right">
          {!isSolo && (
            <div className="score-pill p2">
              <span>P2</span>
              <span style={{ color: '#fff' }}>{p2Score}</span>
              <span style={{ fontSize: '0.9rem' }}>· ×{p2Combo}</span>
            </div>
          )}
          <button
            type="button"
            className={`icon-chip ${showNumbers ? 'active' : ''}`}
            onClick={() => setShowNumbers((v) => !v)}
            title="显示/隐藏器官编号"
          >
            {showNumbers ? <Eye size={14} /> : <EyeOff size={14} />} 编号
          </button>
          <button type="button" className="icon-chip" onClick={onToggleBgm}>
            {settings.bgmEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
        </div>
      </header>

      <div className={`anatomy-stage ${isSolo ? 'solo' : ''}`}>
        <div className="anatomy-pane p1">
          <div className="anatomy-svg-box">
            <AnatomySvg
              diagramId={diagram.id}
              highlightId={p1Pane.highlightId}
              wrongId={p1Pane.wrongId}
              showNumbers={showNumbers}
              onPick={(id) => handlePick('P1', id)}
            />
            {p1Pane.callout && (
              <div
                className="anatomy-callout"
                style={{ left: `${p1Pane.callout.cx}%`, top: `${p1Pane.callout.cy}%` }}
              >
                ✓ {p1Pane.callout.name} +{p1Pane.callout.points}!
              </div>
            )}
          </div>
          {p1Pane.toast && (
            <div className={`anatomy-feedback-toast ${p1Pane.toast.ok ? 'ok' : 'err'}`}>
              {p1Pane.toast.text}
            </div>
          )}
        </div>

        {!isSolo && (
          <>
            <div className="anatomy-divider" />
            <div className="anatomy-pane p2">
              <div className="anatomy-svg-box">
                <AnatomySvg
                  diagramId={diagram.id}
                  highlightId={p2Pane.highlightId}
                  wrongId={p2Pane.wrongId}
                  showNumbers={showNumbers}
                  onPick={(id) => handlePick('P2', id)}
                />
                {p2Pane.callout && (
                  <div
                    className="anatomy-callout"
                    style={{ left: `${p2Pane.callout.cx}%`, top: `${p2Pane.callout.cy}%` }}
                  >
                    ✓ {p2Pane.callout.name} +{p2Pane.callout.points}!
                  </div>
                )}
              </div>
              {p2Pane.toast && (
                <div className={`anatomy-feedback-toast ${p2Pane.toast.ok ? 'ok' : 'err'}`}>
                  {p2Pane.toast.text}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {result && <BioResultModal result={result} onRematch={handleRematch} onBackLobby={onExit} />}
    </div>
  );
}
