import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import type { BioMatchResult, BioMistake, BioSettings } from '../types/bio';
import {
  addBioMistake,
  generateDnaSequence,
  getComplementaryBase,
  type BaseLetter,
} from '../utils/bioHelpers';
import { bioSound } from '../audio/bioSound';
import { BioResultModal } from './BioResultModal';
import '../styles/lab-arenas.css';

interface DnaRushArenaProps {
  settings: BioSettings;
  onExit: () => void;
  onToggleBgm: () => void;
}

interface BaseVisual {
  letter: BaseLetter;
  zh: string;
  color: string;
  bg: string;
  shadow: string;
}

const BASE_STYLES: Record<BaseLetter, BaseVisual> = {
  A: {
    letter: 'A',
    zh: '腺嘌呤',
    color: '#ff5c8a',
    bg: 'rgba(255, 92, 138, 0.16)',
    shadow: 'rgba(255, 92, 138, 0.35)',
  },
  T: {
    letter: 'T',
    zh: '胸腺嘧啶',
    color: '#ffd166',
    bg: 'rgba(255, 209, 102, 0.16)',
    shadow: 'rgba(255, 209, 102, 0.35)',
  },
  U: {
    letter: 'U',
    zh: '尿嘧啶',
    color: '#fb923c',
    bg: 'rgba(251, 146, 60, 0.18)',
    shadow: 'rgba(251, 146, 60, 0.38)',
  },
  C: {
    letter: 'C',
    zh: '胞嘧啶',
    color: '#00d9ff',
    bg: 'rgba(0, 217, 255, 0.16)',
    shadow: 'rgba(0, 217, 255, 0.35)',
  },
  G: {
    letter: 'G',
    zh: '鸟嘌呤',
    color: '#00f5a0',
    bg: 'rgba(0, 245, 160, 0.16)',
    shadow: 'rgba(0, 245, 160, 0.35)',
  },
};

interface DnaSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  size: number;
}

interface TrackState {
  idx: number;
  score: number;
  combo: number;
  maxCombo: number;
  correct: number;
  wrong: number;
  wrongFlash: number;
  lastError: string | null;
}

function createTrack(): TrackState {
  return {
    idx: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    correct: 0,
    wrong: 0,
    wrongFlash: 0,
    lastError: null,
  };
}

export function DnaRushArena({ settings, onExit, onToggleBgm }: DnaRushArenaProps) {
  const isSolo = settings.playerCount === '1p';
  const isTranscription = settings.dnaRule === 'transcription';
  const seqLength = settings.difficulty === 'hard' ? 32 : 24;

  const [sequence, setSequence] = useState<Array<'A' | 'T' | 'C' | 'G'>>(() =>
    generateDnaSequence(seqLength),
  );
  const [p1, setP1] = useState<TrackState>(createTrack);
  const [p2, setP2] = useState<TrackState>(createTrack);
  const [result, setResult] = useState<BioMatchResult | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const endedRef = useRef(false);
  const mistakesRef = useRef<BioMistake[]>([]);
  const seqRef = useRef(sequence);
  const p1Ref = useRef(p1);
  const p2Ref = useRef(p2);
  seqRef.current = sequence;
  p1Ref.current = p1;
  p2Ref.current = p2;

  const animRef = useRef({
    p1SmoothIdx: 0,
    p2SmoothIdx: 0,
    p1ErrFlash: 0,
    p2ErrFlash: 0,
    sparks: [] as DnaSpark[],
  });

  const keypadBases: BaseLetter[] = useMemo(
    () => (isTranscription ? ['A', 'U', 'C', 'G'] : ['A', 'T', 'C', 'G']),
    [isTranscription],
  );

  const finishGame = useCallback(
    (winner: BioMatchResult['winner']) => {
      if (endedRef.current) return;
      endedRef.current = true;
      bioSound.stopBgm();
      if (winner === 'P2' && isSolo) {
        bioSound.playWrong();
      } else {
        bioSound.playVictory();
      }
      const s1 = p1Ref.current;
      const s2 = p2Ref.current;
      const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      const modeName = isTranscription ? 'mRNA 转录合成 (A→U)' : 'DNA 半保留复制 (A-T/C-G)';

      setResult({
        mode: 'dna',
        playerCount: settings.playerCount,
        winner,
        headline:
          winner === 'P1'
            ? isSolo
              ? `极速合成胜利 · 击败 AI 聚合酶!`
              : 'P1 珊瑚链率先完成 100% 合成!'
            : isSolo
            ? 'AI 聚合酶率先完工 · 再冲一次!'
            : 'P2 翡翠链率先完成 100% 合成!',
        subline: `${modeName} · 总长 ${seqLength} 个碱基对 · 用时 ${durationSec}s`,
        p1Score: s1.score,
        p2Score: s2.score,
        p1MaxCombo: s1.maxCombo,
        p2MaxCombo: s2.maxCombo,
        p1Correct: s1.correct,
        p2Correct: s2.correct,
        p1Wrong: s1.wrong,
        p2Wrong: s2.wrong,
        durationSec,
        mistakes: [...mistakesRef.current],
      });
    },
    [isSolo, isTranscription, seqLength, settings.playerCount],
  );

  useEffect(() => {
    bioSound.configure({ sfxEnabled: settings.sfxEnabled, bgmEnabled: settings.bgmEnabled });
    if (settings.bgmEnabled) bioSound.startBgm();
    return () => bioSound.stopBgm();
  }, [settings.bgmEnabled, settings.sfxEnabled]);

  const spawnBondSparks = useCallback((laneIndex: 0 | 1, color: string) => {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth : 1280;
    const h = canvas ? canvas.clientHeight : 400;
    const cx = w * 0.34;
    const cy = laneIndex === 0 ? h * 0.32 : h * 0.72;
    for (let i = 0; i < 14; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 4.2;
      animRef.current.sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 0.55 + Math.random() * 0.25,
        size: 2.2 + Math.random() * 2.8,
      });
    }
  }, []);

  const submitBase = useCallback(
    (player: 'P1' | 'P2', chosen: BaseLetter) => {
      if (endedRef.current) return;
      bioSound.unlock();

      const currentTrack = player === 'P1' ? p1Ref.current : p2Ref.current;
      const templateBase = seqRef.current[currentTrack.idx];
      if (!templateBase) return;
      const expected = getComplementaryBase(templateBase, settings.dnaRule);

      if (chosen === expected) {
        const nextCombo = currentTrack.combo + 1;
        const nextMaxCombo = Math.max(currentTrack.maxCombo, nextCombo);
        const pts = 80 + Math.min(nextCombo, 12) * 10;
        const nextIdx = currentTrack.idx + 1;
        bioSound.playBasePair(chosen, nextCombo);
        spawnBondSparks(player === 'P1' ? 0 : 1, BASE_STYLES[chosen].color);

        const nextState: TrackState = {
          idx: nextIdx,
          score: currentTrack.score + pts,
          combo: nextCombo,
          maxCombo: nextMaxCombo,
          correct: currentTrack.correct + 1,
          wrong: currentTrack.wrong,
          wrongFlash: 0,
          lastError: null,
        };

        if (player === 'P1') {
          p1Ref.current = nextState;
          setP1(nextState);
        } else {
          p2Ref.current = nextState;
          setP2(nextState);
        }

        if (nextIdx >= seqRef.current.length) {
          bioSound.playBurst();
          finishGame(player);
        }
      } else {
        bioSound.playWrong();
        if (player === 'P1') animRef.current.p1ErrFlash = 1;
        else animRef.current.p2ErrFlash = 1;

        const ruleExplain =
          templateBase === 'A' && isTranscription
            ? 'mRNA 转录中不含胸腺嘧啶 T，DNA 模板链上的 A 必须与 mRNA 的 U（尿嘧啶）配对！'
            : templateBase === 'A' || templateBase === 'T'
            ? `碱基互补配对原则：A 与 ${isTranscription ? 'U（转录）/ T（复制）' : 'T'} 配对，之间形成 2 个氢键。`
            : '碱基互补配对原则：C（胞嘧啶）与 G（鸟嘌呤）配对，之间形成 3 个氢键。';

        mistakesRef.current = addBioMistake(mistakesRef.current, {
          id: `dna-${settings.dnaRule}-${templateBase}`,
          prompt: `${isTranscription ? 'mRNA 转录' : 'DNA 复制'}：模板碱基 ${templateBase} 的互补碱基`,
          correctAnswer: `${expected}（${BASE_STYLES[expected].zh}）`,
          explanation: ruleExplain,
          player,
        });

        const nextState: TrackState = {
          ...currentTrack,
          score: Math.max(0, currentTrack.score - (settings.difficulty === 'hard' ? 35 : 15)),
          combo: 0,
          wrong: currentTrack.wrong + 1,
          wrongFlash: Date.now(),
          lastError: `模板 ${templateBase} 应配对 ${expected}（${BASE_STYLES[expected].zh}）！`,
        };

        if (player === 'P1') {
          p1Ref.current = nextState;
          setP1(nextState);
        } else {
          p2Ref.current = nextState;
          setP2(nextState);
        }
      }
    },
    [finishGame, isTranscription, settings.difficulty, settings.dnaRule, spawnBondSparks],
  );

  // Solo AI Polymerase Rival
  useEffect(() => {
    if (!isSolo) return;
    const intervalMs = settings.difficulty === 'hard' ? 780 : 1120;
    const id = window.setInterval(() => {
      if (endedRef.current) return;
      const cur = p2Ref.current;
      const templateBase = seqRef.current[cur.idx];
      if (!templateBase) return;
      const expected = getComplementaryBase(templateBase, settings.dnaRule);
      const nextIdx = cur.idx + 1;
      const nextCombo = cur.combo + 1;
      const nextState: TrackState = {
        idx: nextIdx,
        score: cur.score + 80 + Math.min(nextCombo, 10) * 8,
        combo: nextCombo,
        maxCombo: Math.max(cur.maxCombo, nextCombo),
        correct: cur.correct + 1,
        wrong: cur.wrong,
        wrongFlash: 0,
        lastError: null,
      };
      p2Ref.current = nextState;
      setP2(nextState);
      spawnBondSparks(1, BASE_STYLES[expected].color);
      if (nextIdx >= seqRef.current.length) {
        finishGame('P2');
      }
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [finishGame, isSolo, settings.difficulty, settings.dnaRule, spawnBondSparks]);

  // Keyboard shortcuts
  useEffect(() => {
    const p1Keys = ['a', 's', 'd', 'f'];
    const p2Keys = ['j', 'k', 'l', ';'];
    const numKeys = ['1', '2', '3', '4'];

    const onKeyDown = (e: KeyboardEvent) => {
      if (endedRef.current) return;
      const k = e.key.toLowerCase();
      const idx1 = p1Keys.indexOf(k);
      if (idx1 !== -1) {
        submitBase('P1', keypadBases[idx1]);
        return;
      }
      if (isSolo) {
        const idxN = numKeys.indexOf(k);
        if (idxN !== -1) submitBase('P1', keypadBases[idxN]);
      } else {
        const idx2 = p2Keys.indexOf(k);
        if (idx2 !== -1) submitBase('P2', keypadBases[idx2]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSolo, keypadBases, submitBase]);

  // 60fps Canvas Double-Helix Race Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const anim = animRef.current;
      anim.p1SmoothIdx += (p1Ref.current.idx - anim.p1SmoothIdx) * Math.min(1, dt * 14);
      anim.p2SmoothIdx += (p2Ref.current.idx - anim.p2SmoothIdx) * Math.min(1, dt * 14);
      anim.p1ErrFlash = Math.max(0, anim.p1ErrFlash - dt * 3.5);
      anim.p2ErrFlash = Math.max(0, anim.p2ErrFlash - dt * 3.5);

      ctx.save();
      ctx.scale(dpr, dpr);

      // Deep lab molecular grid background
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#071424');
      bg.addColorStop(0.5, '#0b1d32');
      bg.addColorStop(1, '#06101c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Divider line between P1 and P2 helix tracks
      ctx.strokeStyle = 'rgba(0, 217, 255, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(24, h * 0.52);
      ctx.lineTo(w - 24, h * 0.52);
      ctx.stroke();
      ctx.setLineDash([]);

      const seq = seqRef.current;
      const spacing = Math.max(76, Math.min(98, w / 14));
      const focusX = w * 0.34;

      const drawHelixTrack = (
        centerY: number,
        smoothIdx: number,
        currentIdx: number,
        accentColor: string,
        label: string,
        errFlash: number,
      ) => {
        const amp = Math.min(44, h * 0.115);

        // Lane glow strip
        if (errFlash > 0.05) {
          ctx.fillStyle = `rgba(255, 77, 109, ${errFlash * 0.22})`;
          ctx.fillRect(0, centerY - amp - 36, w, (amp + 36) * 2);
        }

        // Track title & completion pill on far left
        const pct = Math.min(100, Math.round((currentIdx / seq.length) * 100));
        ctx.fillStyle = accentColor;
        ctx.font = '800 13px "JetBrains Mono", "Noto Sans SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${label}  ${currentIdx}/${seq.length} (${pct}%)`, 22, centerY - amp - 24);

        // Sugar-phosphate sinusoidal backbones
        const drawBackbone = (phaseOffset: number, strokeStyle: string) => {
          ctx.strokeStyle = strokeStyle;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          for (let px = 0; px <= w; px += 12) {
            const worldIdx = smoothIdx + (px - focusX) / spacing;
            const py = centerY + Math.sin(worldIdx * 0.65 + phaseOffset) * amp;
            if (px === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        };

        drawBackbone(0, 'rgba(130, 210, 255, 0.38)');
        drawBackbone(Math.PI, `${accentColor}88`);

        // Active target laser beacon
        ctx.save();
        const beamGrad = ctx.createLinearGradient(focusX, centerY - amp - 22, focusX, centerY + amp + 22);
        beamGrad.addColorStop(0, 'rgba(255, 209, 102, 0)');
        beamGrad.addColorStop(0.5, 'rgba(255, 209, 102, 0.24)');
        beamGrad.addColorStop(1, 'rgba(255, 209, 102, 0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(focusX - 28, centerY - amp - 22, 56, (amp + 22) * 2);
        ctx.restore();

        // Draw visible base pairs around smoothIdx
        const minI = Math.max(0, Math.floor(smoothIdx) - 5);
        const maxI = Math.min(seq.length - 1, Math.ceil(smoothIdx) + 9);

        for (let i = minI; i <= maxI; i += 1) {
          const x = focusX + (i - smoothIdx) * spacing;
          if (x < -40 || x > w + 40) continue;

          const templateBase = seq[i];
          const compBase = getComplementaryBase(templateBase, settings.dnaRule);
          const paired = i < currentIdx;
          const isCurrent = i === currentIdx;

          // Keep template always visually upper & synthesized strand lower, gently waving
          const wave = Math.sin(i * 0.65) * (amp * 0.34);
          const topY = centerY - amp * 0.72 + wave;
          const botY = centerY + amp * 0.72 - wave;

          // Hydrogen bonds (2 bonds for A-T / A-U, 3 bonds for C-G)
          const bondCount = templateBase === 'C' || templateBase === 'G' ? 3 : 2;
          if (paired) {
            ctx.strokeStyle = 'rgba(0, 245, 160, 0.78)';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            for (let b = 0; b < bondCount; b += 1) {
              const bx = x + (b - (bondCount - 1) / 2) * 6;
              ctx.beginPath();
              ctx.moveTo(bx, topY + 16);
              ctx.lineTo(bx, botY - 16);
              ctx.stroke();
            }
            ctx.setLineDash([]);
          } else if (isCurrent) {
            ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(x, topY + 18);
            ctx.lineTo(x, botY - 18);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Template Base Capsule (Top)
          const tStyle = BASE_STYLES[templateBase];
          const r = isCurrent ? 21 : 17;
          ctx.save();
          if (isCurrent) {
            ctx.shadowColor = tStyle.color;
            ctx.shadowBlur = 18;
          }
          ctx.fillStyle = '#091829';
          ctx.strokeStyle = tStyle.color;
          ctx.lineWidth = isCurrent ? 3 : 2;
          ctx.beginPath();
          ctx.arc(x, topY, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = tStyle.color;
          ctx.font = `900 ${isCurrent ? 20 : 16}px "Orbitron", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(templateBase, x, topY + 1);
          ctx.restore();

          // Complementary Base Capsule (Bottom)
          ctx.save();
          if (paired) {
            const cStyle = BASE_STYLES[compBase];
            ctx.fillStyle = cStyle.bg;
            ctx.strokeStyle = cStyle.color;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(x, botY, 17, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 16px "Orbitron", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(compBase, x, botY + 1);
          } else if (isCurrent) {
            const pulse = 1 + Math.sin(now * 0.01) * 0.09;
            ctx.strokeStyle = '#ffd166';
            ctx.fillStyle = 'rgba(255, 209, 102, 0.16)';
            ctx.lineWidth = 2.6;
            ctx.shadowColor = '#ffd166';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.arc(x, botY, 21 * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffd166';
            ctx.font = '900 20px "Orbitron", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('?', x, botY + 1);
          } else {
            ctx.strokeStyle = 'rgba(140, 200, 240, 0.24)';
            ctx.fillStyle = 'rgba(10, 22, 36, 0.65)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(x, botY, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
      };

      drawHelixTrack(
        h * 0.31,
        anim.p1SmoothIdx,
        p1Ref.current.idx,
        '#ff5c8a',
        isSolo ? '1P 你的合成链' : 'P1 珊瑚合成链',
        anim.p1ErrFlash,
      );
      drawHelixTrack(
        h * 0.74,
        anim.p2SmoothIdx,
        p2Ref.current.idx,
        '#00f5a0',
        isSolo ? 'AI 聚合酶对手' : 'P2 翡翠合成链',
        anim.p2ErrFlash,
      );

      // Hydrogen bond sparks
      for (let i = anim.sparks.length - 1; i >= 0; i -= 1) {
        const sp = anim.sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life -= dt;
        if (sp.life <= 0) {
          anim.sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [isSolo, settings.dnaRule]);

  const handleRestart = () => {
    endedRef.current = false;
    startTimeRef.current = Date.now();
    mistakesRef.current = [];
    const nextSeq = generateDnaSequence(seqLength);
    seqRef.current = nextSeq;
    setSequence(nextSeq);
    const fresh1 = createTrack();
    const fresh2 = createTrack();
    p1Ref.current = fresh1;
    p2Ref.current = fresh2;
    setP1(fresh1);
    setP2(fresh2);
    animRef.current.p1SmoothIdx = 0;
    animRef.current.p2SmoothIdx = 0;
    animRef.current.sparks = [];
    setResult(null);
    if (settings.bgmEnabled) bioSound.startBgm();
  };

  const renderKeypad = (player: 'P1' | 'P2', track: TrackState) => {
    const isP1 = player === 'P1';
    const currentTemplate = sequence[track.idx];
    const keys = isSolo ? ['1', '2', '3', '4'] : isP1 ? ['A', 'S', 'D', 'F'] : ['J', 'K', 'L', ';'];

    return (
      <section
        className="dna-pad-panel"
        style={{
          borderColor: isP1 ? 'rgba(255, 92, 138, 0.4)' : 'rgba(0, 245, 160, 0.4)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontWeight: 900,
                fontSize: '0.82rem',
                padding: '3px 10px',
                borderRadius: 999,
                background: isP1 ? 'var(--p1-soft)' : 'var(--p2-soft)',
                color: isP1 ? '#ff99b8' : '#8affd4',
              }}
            >
              {isSolo ? '1P 碱基控制台' : `${player} ${isP1 ? '珊瑚链' : '翡翠链'}`}
            </span>
            {currentTemplate && (
              <span style={{ fontSize: '0.94rem', fontWeight: 800, color: '#fff' }}>
                当前模板碱基：
                <strong
                  style={{
                    color: BASE_STYLES[currentTemplate].color,
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.22rem',
                    marginLeft: 4,
                  }}
                >
                  {currentTemplate}
                </strong>
              </span>
            )}
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: 'var(--bio-gold)' }}>
            COMBO ×{track.combo}
          </span>
        </div>

        <div className="dna-keys-row">
          {keypadBases.map((base, idx) => {
            const st = BASE_STYLES[base];
            return (
              <button
                key={base}
                type="button"
                className="dna-base-btn"
                style={{
                  color: st.color,
                  borderColor: st.color,
                  background: st.bg,
                  boxShadow: `0 0 22px ${st.shadow}`,
                }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  submitBase(player, base);
                }}
              >
                <span className="dna-base-letter">{base}</span>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#eef8ff' }}>{st.zh}</span>
                <span className="dna-base-hint">[{keys[idx]}]</span>
              </button>
            );
          })}
        </div>

        <div
          style={{
            minHeight: 22,
            fontSize: '0.82rem',
            fontWeight: 700,
            color: track.lastError ? '#ffb3c4' : 'var(--text-muted)',
            textAlign: 'center',
          }}
        >
          {track.lastError
            ? `✗ ${track.lastError}`
            : isTranscription
            ? 'mRNA 转录规则：A→U · T→A · C→G · G→C（注意：RNA 不含 T！）'
            : 'DNA 复制规则：A↔T（2氢键）· C↔G（3氢键）'}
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
          </div>
        </div>

        <div className="prompt-center-box">
          <div className="prompt-sub-row">
            <span>🧪 DNA 碱基极速配对</span>
            <span style={{ color: '#ffd166', fontWeight: 900 }}>
              {isTranscription ? 'mRNA 转录模式 (A→U)' : 'DNA 复制模式 (A↔T / C↔G)'}
            </span>
            <span>全长 {seqLength} bp</span>
          </div>
          <div className="prompt-main-text">
            {isTranscription
              ? '看模板 DNA 碱基，极速按下互补 mRNA 碱基（A→U）！'
              : '看模板 DNA 碱基，极速按下互补碱基完成双螺旋合成！'}
          </div>
        </div>

        <div className="topbar-side right">
          <div className="score-pill p2">
            <span>{p2.score}</span>
            <span>{isSolo ? 'AI' : 'P2'}</span>
          </div>
          <button
            type="button"
            className={`icon-chip ${settings.bgmEnabled ? 'active' : ''}`}
            onClick={onToggleBgm}
          >
            {settings.bgmEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
        </div>
      </header>

      {/* Top 60fps Double-Helix Canvas */}
      <div className="bio-battle-stage" style={{ flex: '0 0 50%' }}>
        <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      </div>

      {/* Bottom Oversized Glowing Base Keypads */}
      <div className={`dna-keypad-deck ${isSolo ? 'solo' : ''}`}>
        {renderKeypad('P1', p1)}
        {!isSolo && renderKeypad('P2', p2)}
      </div>

      {result && <BioResultModal result={result} onRematch={handleRestart} onBackLobby={onExit} />}
    </div>
  );
}
