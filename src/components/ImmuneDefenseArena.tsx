import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ShieldAlert, Volume2, VolumeX } from 'lucide-react';
import { IMMUNE_QUESTIONS } from '../data/immuneData';
import type { BioMatchResult, BioMistake, BioSettings, ImmuneQuestion } from '../types/bio';
import { addBioMistake, shuffleArray } from '../utils/bioHelpers';
import { bioSound } from '../audio/bioSound';
import { BioResultModal } from './BioResultModal';
import '../styles/lab-arenas.css';

interface ImmuneDefenseArenaProps {
  settings: BioSettings;
  customQuestions: ImmuneQuestion[];
  onExit: () => void;
  onToggleBgm: () => void;
}

interface DrawnQuestion {
  q: ImmuneQuestion;
  options: string[];
}

interface PanelFeedback {
  selected: string;
  ok: boolean;
  explanation: string;
}

interface HomingMissile {
  id: number;
  fromX: number;
  fromY: number;
  ctrlX: number;
  ctrlY: number;
  t: number;
  speed: number;
  color: string;
  damage: number;
  isCrit: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
}

interface RedBloodCell {
  x: number;
  y: number;
  rx: number;
  ry: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  alpha: number;
}

function drawYAntibody(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, color: string, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;

  // Stem pointing back, Y-arms pointing forward (+x)
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.lineTo(1, 0);
  ctx.moveTo(1, 0);
  ctx.lineTo(12, -10);
  ctx.moveTo(1, 0);
  ctx.lineTo(12, 10);
  ctx.stroke();

  // Inner bright tips
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(4, -3);
  ctx.lineTo(12, -10);
  ctx.moveTo(4, 3);
  ctx.lineTo(12, 10);
  ctx.stroke();
  ctx.restore();
}

export function ImmuneDefenseArena({
  settings,
  customQuestions,
  onExit,
  onToggleBgm,
}: ImmuneDefenseArenaProps) {
  const isSolo = settings.playerCount === '1p';
  const maxBossHp = settings.bossHp;

  const questionPool = useMemo(() => {
    const builtIn = IMMUNE_QUESTIONS.filter((q) => q.stage === settings.stage);
    const customForStage = customQuestions.filter((q) => q.stage === settings.stage);
    const merged = [...customForStage, ...builtIn];
    return merged.length > 0 ? merged : IMMUNE_QUESTIONS;
  }, [customQuestions, settings.stage]);

  const drawQuestion = useCallback(
    (avoidId?: string): DrawnQuestion => {
      const candidates = questionPool.filter((q) => q.id !== avoidId);
      const chosen =
        candidates[Math.floor(Math.random() * candidates.length)] ?? questionPool[0];
      return {
        q: chosen,
        options: shuffleArray(chosen.options),
      };
    },
    [questionPool],
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef(Date.now());
  const endedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const [bossHp, setBossHp] = useState(maxBossHp);
  const [defenseHp, setDefenseHp] = useState(100);
  const [teamCombo, setTeamCombo] = useState(0);
  const [virusChargePct, setVirusChargePct] = useState(0);
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [p1Q, setP1Q] = useState<DrawnQuestion>(() => drawQuestion());
  const [p2Q, setP2Q] = useState<DrawnQuestion>(() => drawQuestion());
  const [p1Feedback, setP1Feedback] = useState<PanelFeedback | null>(null);
  const [p2Feedback, setP2Feedback] = useState<PanelFeedback | null>(null);
  const [shaking, setShaking] = useState(false);
  const [result, setResult] = useState<BioMatchResult | null>(null);

  const p1QRef = useRef(p1Q);
  const p2QRef = useRef(p2Q);
  const p1FbRef = useRef(p1Feedback);
  const p2FbRef = useRef(p2Feedback);
  p1QRef.current = p1Q;
  p2QRef.current = p2Q;
  p1FbRef.current = p1Feedback;
  p2FbRef.current = p2Feedback;

  const statsRef = useRef({
    bossHp: maxBossHp,
    defenseHp: 100,
    teamCombo: 0,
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

  const fxRef = useRef({
    nextMissileId: 1,
    missiles: [] as HomingMissile[],
    sparks: [] as Spark[],
    texts: [] as FloatingText[],
    rings: [] as ShockRing[],
    rbcs: [] as RedBloodCell[],
    bossHitFlash: 0,
    bossRecoil: 0,
    virusCharge: 0,
    p1Pulse: 0,
    p2Pulse: 0,
  });

  const clearScheduled = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const triggerShake = useCallback(() => {
    setShaking(true);
    const id = window.setTimeout(() => setShaking(false), 240);
    timersRef.current.push(id);
  }, []);

  const finishGame = useCallback(
    (victory: boolean) => {
      if (endedRef.current) return;
      endedRef.current = true;
      clearScheduled();
      bioSound.stopBgm();
      if (victory) {
        bioSound.playVictory();
      } else {
        bioSound.playWrong();
      }
      const s = statsRef.current;
      const winner: BioMatchResult['winner'] = victory
        ? isSolo
          ? 'P1'
          : 'TEAM_WIN'
        : 'TEAM_LOSE';

      setResult({
        mode: 'immune',
        playerCount: settings.playerCount,
        winner,
        headline: victory
          ? isSolo
            ? '变异病毒清除完毕 · 免疫防线大捷!'
            : '双人免疫联防成功 · 彻底清除变异病毒!'
          : '免疫防线失守 · 请复盘错题再战!',
        subline: `${settings.stage === 'junior' ? '初中生物' : '高中生物'} · BOSS 总血量 ${maxBossHp}`,
        p1Score: s.p1Score,
        p2Score: s.p2Score,
        p1MaxCombo: s.p1MaxCombo,
        p2MaxCombo: s.p2MaxCombo,
        p1Correct: s.p1Correct,
        p2Correct: s.p2Correct,
        p1Wrong: s.p1Wrong,
        p2Wrong: s.p2Wrong,
        durationSec: Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)),
        mistakes: [...s.mistakes],
      });
    },
    [clearScheduled, isSolo, maxBossHp, settings.playerCount, settings.stage],
  );

  useEffect(() => {
    bioSound.configure({ sfxEnabled: settings.sfxEnabled, bgmEnabled: settings.bgmEnabled });
    if (settings.bgmEnabled) bioSound.startBgm();
    return () => {
      bioSound.stopBgm();
      clearScheduled();
    };
  }, [clearScheduled, settings.bgmEnabled, settings.sfxEnabled]);

  const spawnExplosion = useCallback((x: number, y: number, color: string, count = 20) => {
    const fx = fxRef.current;
    fx.rings.push({ x, y, r: 16, maxR: 115, color, life: 1 });
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 2.4 + Math.random() * 5.2;
      fx.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        maxLife: 0.5 + Math.random() * 0.35,
        color: i % 3 === 0 ? '#ffffff' : color,
        size: 2.5 + Math.random() * 3.5,
      });
    }
  }, []);

  const handleAnswer = useCallback(
    (player: 'P1' | 'P2', option: string) => {
      if (endedRef.current) return;
      if (player === 'P1' && p1FbRef.current) return;
      if (player === 'P2' && p2FbRef.current) return;
      bioSound.unlock();

      const drawn = player === 'P1' ? p1QRef.current : p2QRef.current;
      const ok = option === drawn.q.answer;
      const s = statsRef.current;
      const fx = fxRef.current;

      if (ok) {
        if (player === 'P1') {
          s.p1Correct += 1;
          s.p1Combo += 1;
          s.p1MaxCombo = Math.max(s.p1MaxCombo, s.p1Combo);
          fx.p1Pulse = 1;
        } else {
          s.p2Correct += 1;
          s.p2Combo += 1;
          s.p2MaxCombo = Math.max(s.p2MaxCombo, s.p2Combo);
          fx.p2Pulse = 1;
        }

        s.teamCombo += 1;
        setTeamCombo(s.teamCombo);

        const isCrit = s.teamCombo > 0 && s.teamCombo % 4 === 0;
        const playerCombo = player === 'P1' ? s.p1Combo : s.p2Combo;
        const dmg = Math.round(
          (isCrit ? 240 : 140) + Math.min(playerCombo, 10) * 14 + (isSolo ? 25 : 0),
        );

        if (player === 'P1') {
          s.p1Score += dmg;
          setP1Score(s.p1Score);
        } else {
          s.p2Score += dmg;
          setP2Score(s.p2Score);
        }

        bioSound.playMissile(playerCombo);

        // Push back virus mutation charge slightly on accurate hits
        fx.virusCharge = Math.max(0, fx.virusCharge - (isCrit ? 0.28 : 0.14));

        // Spawn homing Y-shaped antibody missile from player guardian
        const canvas = canvasRef.current;
        const w = canvas ? canvas.clientWidth : 1280;
        const h = canvas ? canvas.clientHeight : 380;
        const fromX = player === 'P1' ? w * (isSolo ? 0.2 : 0.15) : w * 0.85;
        const fromY = h * 0.56;
        const ctrlX = (fromX + w * 0.5) * 0.5;
        const ctrlY = fromY - 95 - Math.random() * 55;

        fx.missiles.push({
          id: fx.nextMissileId++,
          fromX,
          fromY,
          ctrlX,
          ctrlY,
          t: 0,
          speed: isCrit ? 0.055 : 0.068,
          color: player === 'P1' ? '#ff5c8a' : '#00f5a0',
          damage: dmg,
          isCrit,
        });

        const fb: PanelFeedback = {
          selected: option,
          ok: true,
          explanation: `✓ 命中！释放${isCrit ? '超级抗体连击' : '特异性抗体'} -${dmg} HP`,
        };
        if (player === 'P1') setP1Feedback(fb);
        else setP2Feedback(fb);

        const tid = window.setTimeout(() => {
          if (endedRef.current) return;
          if (player === 'P1') {
            setP1Feedback(null);
            setP1Q(drawQuestion(drawn.q.id));
          } else {
            setP2Feedback(null);
            setP2Q(drawQuestion(drawn.q.id));
          }
        }, 320);
        timersRef.current.push(tid);
      } else {
        bioSound.playWrong();
        triggerShake();

        if (player === 'P1') {
          s.p1Wrong += 1;
          s.p1Combo = 0;
        } else {
          s.p2Wrong += 1;
          s.p2Combo = 0;
        }
        s.teamCombo = 0;
        setTeamCombo(0);

        const penaltyHp = settings.difficulty === 'hard' ? 10 : 6;
        s.defenseHp = Math.max(0, s.defenseHp - penaltyHp);
        setDefenseHp(s.defenseHp);

        s.mistakes = addBioMistake(s.mistakes, {
          id: `immune-${drawn.q.id}`,
          prompt: drawn.q.question,
          correctAnswer: drawn.q.answer,
          explanation: drawn.q.explanation,
          player,
        });

        const fb: PanelFeedback = {
          selected: option,
          ok: false,
          explanation: `✗ 正解：${drawn.q.answer}｜${drawn.q.explanation}`,
        };
        if (player === 'P1') setP1Feedback(fb);
        else setP2Feedback(fb);

        if (s.defenseHp <= 0) {
          finishGame(false);
          return;
        }

        const tid = window.setTimeout(() => {
          if (endedRef.current) return;
          if (player === 'P1') {
            setP1Feedback(null);
            setP1Q(drawQuestion(drawn.q.id));
          } else {
            setP2Feedback(null);
            setP2Q(drawQuestion(drawn.q.id));
          }
        }, 1050);
        timersRef.current.push(tid);
      }
    },
    [drawQuestion, finishGame, isSolo, settings.difficulty, triggerShake],
  );

  // Keyboard support
  useEffect(() => {
    const p1Keys = ['a', 's', 'd', 'f'];
    const p2Keys = ['j', 'k', 'l', ';'];
    const numKeys = ['1', '2', '3', '4'];

    const onKeyDown = (e: KeyboardEvent) => {
      if (endedRef.current) return;
      const k = e.key.toLowerCase();
      const p1Idx = p1Keys.indexOf(k);
      if (p1Idx !== -1 && p1QRef.current.options[p1Idx]) {
        handleAnswer('P1', p1QRef.current.options[p1Idx]);
        return;
      }
      if (isSolo) {
        const nIdx = numKeys.indexOf(k);
        if (nIdx !== -1 && p1QRef.current.options[nIdx]) {
          handleAnswer('P1', p1QRef.current.options[nIdx]);
        }
      } else {
        const p2Idx = p2Keys.indexOf(k);
        if (p2Idx !== -1 && p2QRef.current.options[p2Idx]) {
          handleAnswer('P2', p2QRef.current.options[p2Idx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAnswer, isSolo]);

  // 60fps Canvas Bloodstream + Spiky Mutant Virus BOSS + Homing Y-Antibody Missiles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fx = fxRef.current;
    if (fx.rbcs.length === 0) {
      for (let i = 0; i < 18; i += 1) {
        fx.rbcs.push({
          x: Math.random() * 1400,
          y: Math.random() * 440,
          rx: 16 + Math.random() * 18,
          ry: 9 + Math.random() * 10,
          vx: 0.45 + Math.random() * 0.85,
          vy: (Math.random() - 0.5) * 0.25,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.014,
          alpha: 0.14 + Math.random() * 0.18,
        });
      }
    }

    let rafId = 0;
    let lastTs = performance.now();
    let lastChargeUiSync = 0;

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

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Deep bioluminescent bloodstream vessel background
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.52, 20, w * 0.5, h * 0.5, w * 0.65);
      bgGrad.addColorStop(0, '#2a1228');
      bgGrad.addColorStop(0.45, '#121b30');
      bgGrad.addColorStop(1, '#060d18');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle glowing vessel wall curves top & bottom
      ctx.strokeStyle = 'rgba(255, 77, 109, 0.16)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.14);
      ctx.bezierCurveTo(w * 0.3, h * 0.06, w * 0.7, h * 0.2, w, h * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, h * 0.88);
      ctx.bezierCurveTo(w * 0.35, h * 0.96, w * 0.68, h * 0.82, w, h * 0.9);
      ctx.stroke();

      // 2. Drifting translucent Red Blood Cells
      for (const rbc of fx.rbcs) {
        rbc.x += rbc.vx;
        rbc.y += rbc.vy;
        rbc.angle += rbc.spin;
        if (rbc.x > w + 40) rbc.x = -40;
        if (rbc.y < -30) rbc.y = h + 30;
        if (rbc.y > h + 30) rbc.y = -30;

        ctx.save();
        ctx.translate(rbc.x, rbc.y);
        ctx.rotate(rbc.angle);
        ctx.fillStyle = `rgba(220, 48, 86, ${rbc.alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, rbc.rx, rbc.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(110, 18, 42, ${rbc.alpha * 1.15})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, rbc.rx * 0.52, rbc.ry * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const bossX = w * 0.5 + (fx.bossRecoil > 0 ? (Math.random() - 0.5) * 14 * fx.bossRecoil : 0);
      const bossY = h * 0.56 + Math.sin(now * 0.0026) * 7;

      // 3. Virus Mutation Attack Charge
      if (!endedRef.current) {
        const chargeRate = settings.difficulty === 'hard' ? 0.145 : 0.095;
        fx.virusCharge += dt * chargeRate;
        if (fx.virusCharge >= 1) {
          fx.virusCharge = 0;
          const s = statsRef.current;
          const dmg = settings.difficulty === 'hard' ? 14 : 9;
          s.defenseHp = Math.max(0, s.defenseHp - dmg);
          setDefenseHp(s.defenseHp);
          bioSound.playWrong();
          triggerShake();
          fx.rings.push({ x: bossX, y: bossY, r: 30, maxR: 220, color: '#ff4d6d', life: 1 });
          fx.texts.push({
            x: bossX,
            y: bossY - 62,
            vy: -1.1,
            text: `病毒脉冲入侵！防线 -${dmg}%`,
            color: '#ff6b8a',
            life: 1,
            maxLife: 1.25,
            scale: 1.05,
          });
          if (s.defenseHp <= 0) {
            finishGame(false);
          }
        }
        if (now - lastChargeUiSync > 120) {
          lastChargeUiSync = now;
          setVirusChargePct(Math.round(fx.virusCharge * 100));
        }
      }

      // 4. Draw Immune Guardians (P1 left, P2 right if 2P)
      const drawGuardian = (gx: number, gy: number, color: string, label: string, pulse: number) => {
        const r = 34 + pulse * 10;
        ctx.save();
        ctx.translate(gx, gy + Math.sin(now * 0.003 + gx) * 5);

        const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, r * 1.9);
        halo.addColorStop(0, `${color}55`);
        halo.addColorStop(1, 'transparent');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
        ctx.fill();

        // Outer immune cell membrane
        ctx.fillStyle = 'rgba(10, 28, 46, 0.85)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Nucleus
        ctx.fillStyle = `${color}88`;
        ctx.beginPath();
        ctx.arc(-4, 2, r * 0.45, 0, Math.PI * 2);
        ctx.fill();

        // Orbiting receptors
        for (let k = 0; k < 6; k += 1) {
          const ang = now * 0.0014 + (k * Math.PI * 2) / 6;
          drawYAntibody(ctx, Math.cos(ang) * (r + 8), Math.sin(ang) * (r + 8), ang, color, 0.48);
        }

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, 0, r + 26);
        ctx.restore();
      };

      fx.p1Pulse = Math.max(0, fx.p1Pulse - dt * 3.2);
      fx.p2Pulse = Math.max(0, fx.p2Pulse - dt * 3.2);
      drawGuardian(w * (isSolo ? 0.2 : 0.15), h * 0.56, '#ff5c8a', isSolo ? '1P B淋巴细胞' : 'P1 B细胞', fx.p1Pulse);
      if (!isSolo) {
        drawGuardian(w * 0.85, h * 0.56, '#00f5a0', 'P2 T细胞', fx.p2Pulse);
      }

      // 5. Draw Spiky Mutant Virus BOSS
      const bossRadius = Math.min(64, h * 0.19);
      fx.bossHitFlash = Math.max(0, fx.bossHitFlash - dt * 5);
      fx.bossRecoil = Math.max(0, fx.bossRecoil - dt * 4.5);

      ctx.save();
      ctx.translate(bossX, bossY);

      // Virus danger aura (intensifies as mutation charge nears 100%)
      const auraR = bossRadius * (1.85 + fx.virusCharge * 0.65);
      const aura = ctx.createRadialGradient(0, 0, bossRadius * 0.4, 0, 0, auraR);
      aura.addColorStop(0, `rgba(255, 55, 110, ${0.32 + fx.virusCharge * 0.3})`);
      aura.addColorStop(0.6, 'rgba(168, 85, 247, 0.16)');
      aura.addColorStop(1, 'transparent');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Rotating Spike Proteins (14 spikes)
      const spikeCount = 14;
      for (let i = 0; i < spikeCount; i += 1) {
        const ang = now * 0.0008 + (i * Math.PI * 2) / spikeCount;
        const pulseLen = bossRadius + 18 + Math.sin(now * 0.006 + i) * 4;
        const sx = Math.cos(ang) * (bossRadius - 2);
        const sy = Math.sin(ang) * (bossRadius - 2);
        const ex = Math.cos(ang) * pulseLen;
        const ey = Math.sin(ang) * pulseLen;

        ctx.strokeStyle = fx.bossHitFlash > 0.2 ? '#ffffff' : '#ff4d8d';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Mushroom spike crown
        ctx.fillStyle = fx.bossHitFlash > 0.2 ? '#ffffff' : '#ff85b3';
        ctx.beginPath();
        ctx.arc(ex, ey, 6.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Viral Capsid Body
      const capsidGrad = ctx.createRadialGradient(-16, -16, 6, 0, 0, bossRadius);
      if (fx.bossHitFlash > 0.15) {
        capsidGrad.addColorStop(0, '#ffffff');
        capsidGrad.addColorStop(1, '#ff7aa8');
      } else {
        capsidGrad.addColorStop(0, '#c026d3');
        capsidGrad.addColorStop(0.55, '#881337');
        capsidGrad.addColorStop(1, '#3b0726');
      }
      ctx.fillStyle = capsidGrad;
      ctx.strokeStyle = '#ff4d8d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, bossRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Capsid glowing RNA inner ring
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.42)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, bossRadius * 0.64, now * 0.002, now * 0.002 + Math.PI * 1.75);
      ctx.stroke();
      ctx.setLineDash([]);

      // Menacing glowing virus eyes
      ctx.fillStyle = '#ffe066';
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(-22, -10);
      ctx.lineTo(-6, -3);
      ctx.lineTo(-18, 4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(22, -10);
      ctx.lineTo(6, -3);
      ctx.lineTo(18, 4);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      // Mutation charge progress ring around Boss
      if (fx.virusCharge > 0.05) {
        ctx.strokeStyle = fx.virusCharge > 0.72 ? '#ff4d6d' : '#ffd166';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, bossRadius + 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fx.virusCharge);
        ctx.stroke();
      }

      ctx.restore();

      // 6. Update & Draw Homing Y-Shaped Antibody Missiles
      for (let i = fx.missiles.length - 1; i >= 0; i -= 1) {
        const m = fx.missiles[i];
        m.t += m.speed;
        const u = 1 - m.t;
        const x = u * u * m.fromX + 2 * u * m.t * m.ctrlX + m.t * m.t * bossX;
        const y = u * u * m.fromY + 2 * u * m.t * m.ctrlY + m.t * m.t * bossY;
        const dx = 2 * u * (m.ctrlX - m.fromX) + 2 * m.t * (bossX - m.ctrlX);
        const dy = 2 * u * (m.ctrlY - m.fromY) + 2 * m.t * (bossY - m.ctrlY);
        const ang = Math.atan2(dy, dx);

        // Glowing trail particle
        fx.sparks.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8,
          life: 0.45,
          maxLife: 0.45,
          color: m.color,
          size: m.isCrit ? 4 : 2.6,
        });

        drawYAntibody(ctx, x, y, ang, m.color, m.isCrit ? 1.35 : 1.05);

        if (m.t >= 1) {
          fx.missiles.splice(i, 1);
          fx.bossHitFlash = 1;
          fx.bossRecoil = m.isCrit ? 1 : 0.55;
          spawnExplosion(bossX, bossY, m.color, m.isCrit ? 28 : 16);
          if (m.isCrit) {
            bioSound.playBurst();
            triggerShake();
          }

          const s = statsRef.current;
          s.bossHp = Math.max(0, s.bossHp - m.damage);
          setBossHp(s.bossHp);

          fx.texts.push({
            x: bossX + (Math.random() - 0.5) * 60,
            y: bossY - 36,
            vy: -1.45,
            text: m.isCrit ? `抗体暴击! -${m.damage}` : `-${m.damage}`,
            color: m.isCrit ? '#ffd166' : m.color,
            life: 1,
            maxLife: 0.95,
            scale: m.isCrit ? 1.32 : 1,
          });

          if (s.bossHp <= 0 && !endedRef.current) {
            spawnExplosion(bossX, bossY, '#00f5a0', 48);
            const tid = window.setTimeout(() => finishGame(true), 420);
            timersRef.current.push(tid);
          }
        }
      }

      // 7. Shock Rings
      for (let i = fx.rings.length - 1; i >= 0; i -= 1) {
        const ring = fx.rings[i];
        ring.r += (ring.maxR - ring.r) * 0.16;
        ring.life -= dt * 2.1;
        if (ring.life <= 0) {
          fx.rings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = Math.max(0, ring.life);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 8. Sparks
      for (let i = fx.sparks.length - 1; i >= 0; i -= 1) {
        const sp = fx.sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life -= dt;
        if (sp.life <= 0) {
          fx.sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 9. Floating Damage Texts
      for (let i = fx.texts.length - 1; i >= 0; i -= 1) {
        const ft = fx.texts[i];
        ft.y += ft.vy;
        ft.life -= dt / ft.maxLife;
        if (ft.life <= 0) {
          fx.texts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.4));
        ctx.font = `900 ${Math.round(22 * ft.scale)}px "Orbitron", "Noto Sans SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#06111c';
        ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [finishGame, isSolo, settings.difficulty, spawnExplosion, triggerShake]);

  const handleRestart = () => {
    clearScheduled();
    endedRef.current = false;
    startTimeRef.current = Date.now();
    statsRef.current = {
      bossHp: maxBossHp,
      defenseHp: 100,
      teamCombo: 0,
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
    fxRef.current.missiles = [];
    fxRef.current.sparks = [];
    fxRef.current.texts = [];
    fxRef.current.rings = [];
    fxRef.current.virusCharge = 0;
    setBossHp(maxBossHp);
    setDefenseHp(100);
    setTeamCombo(0);
    setVirusChargePct(0);
    setP1Score(0);
    setP2Score(0);
    setP1Feedback(null);
    setP2Feedback(null);
    setP1Q(drawQuestion());
    setP2Q(drawQuestion());
    setResult(null);
    if (settings.bgmEnabled) bioSound.startBgm();
  };

  const bossPct = Math.max(0, Math.round((bossHp / maxBossHp) * 100));

  const renderQuizPanel = (
    player: 'P1' | 'P2',
    drawn: DrawnQuestion,
    fb: PanelFeedback | null,
  ) => {
    const isP1 = player === 'P1';
    const keys = isSolo ? ['1', '2', '3', '4'] : isP1 ? ['A', 'S', 'D', 'F'] : ['J', 'K', 'L', ';'];

    return (
      <section className={`bio-quiz-panel ${isP1 ? 'p1' : 'p2'}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.76rem',
              fontWeight: 800,
              padding: '2px 9px',
              borderRadius: 999,
              background: isP1 ? 'var(--p1-soft)' : 'var(--p2-soft)',
              color: isP1 ? '#ff99b8' : '#8affd4',
            }}
          >
            {isSolo ? '1P 抗体炮台' : `${player} ${isP1 ? 'B细胞炮台' : 'T细胞炮台'}`}
          </span>
          <span
            style={{
              fontSize: '0.76rem',
              padding: '2px 9px',
              borderRadius: 999,
              background: 'rgba(0, 217, 255, 0.12)',
              color: 'var(--bio-cyan)',
              fontWeight: 700,
            }}
          >
            考点 · {drawn.q.topic}
          </span>
        </div>

        <div className="bio-question-text">{drawn.q.question}</div>

        <div className="bio-options-grid">
          {drawn.options.map((opt, idx) => {
            const isSelected = fb?.selected === opt;
            const isRight = opt === drawn.q.answer;
            let stateClass = '';
            if (fb) {
              if (isRight) stateClass = 'ok';
              else if (isSelected && !fb.ok) stateClass = 'err';
            }
            return (
              <button
                key={`${drawn.q.id}-${opt}`}
                type="button"
                className={`bio-opt-btn ${stateClass}`}
                disabled={Boolean(fb)}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleAnswer(player, opt);
                }}
              >
                <span className="bio-opt-key">{keys[idx]}</span>
                <span className="bio-opt-text">{opt}</span>
              </button>
            );
          })}
        </div>

        <div
          style={{
            marginTop: 8,
            minHeight: 24,
            fontSize: '0.8rem',
            fontWeight: 700,
            color: fb ? (fb.ok ? '#8affd4' : '#ffb3c4') : 'var(--text-muted)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {fb ? fb.explanation : '答对发射追踪抗体导弹击退病毒蓄力；每 4 连击触发团队暴击！'}
        </div>
      </section>
    );
  };

  return (
    <div className={`arena-shell ${shaking ? 'shaking' : ''}`}>
      {/* Top Bloodstream Canvas Stage */}
      <div className="bio-battle-stage">
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', display: 'block' }}
        />

        {/* Floating HUD Overlay */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'start',
            gap: 12,
            padding: '10px 20px',
            pointerEvents: 'none',
          }}
        >
          {/* Left HUD */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, pointerEvents: 'auto' }}>
            <button type="button" className="icon-chip" onClick={onExit}>
              <ArrowLeft size={15} /> 大厅
            </button>
            <div className="score-pill p1">
              <span>{isSolo ? '1P' : 'P1'}</span>
              <span>{p1Score}</span>
            </div>
          </div>

          {/* Center Boss & Immunity Bars */}
          <div
            style={{
              width: 'min(540px, 46vw)',
              padding: '8px 16px',
              borderRadius: 14,
              background: 'rgba(6, 15, 25, 0.84)',
              border: '1.5px solid rgba(255, 77, 109, 0.45)',
              backdropFilter: 'blur(6px)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '0.82rem',
                fontWeight: 900,
              }}
            >
              <span style={{ color: '#ff85a8' }}>🧬 变异病毒 BOSS</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: '#fff' }}>
                {bossHp} / {maxBossHp} HP ({bossPct}%)
              </span>
            </div>
            <div
              style={{
                height: 12,
                borderRadius: 999,
                background: 'rgba(255,255,255,0.1)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${bossPct}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #ff4d6d 0%, #c026d3 100%)',
                  boxShadow: '0 0 14px rgba(255, 77, 109, 0.7)',
                  transition: 'width 0.18s ease-out',
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                fontSize: '0.76rem',
                fontFamily: 'var(--font-mono)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
                <span style={{ color: '#00f5a0', whiteSpace: 'nowrap' }}>🛡 防线 {defenseHp}%</span>
                <div
                  style={{
                    flex: 1,
                    height: 6,
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.1)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${defenseHp}%`,
                      height: '100%',
                      background: defenseHp > 35 ? '#00f5a0' : '#ff4d6d',
                      transition: 'width 0.2s',
                    }}
                  />
                </div>
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  color: virusChargePct >= 70 ? '#ff6b8a' : '#ffd166',
                  whiteSpace: 'nowrap',
                }}
              >
                <ShieldAlert size={13} /> 脉冲蓄力 {virusChargePct}%
              </span>
              {teamCombo >= 2 && (
                <span style={{ color: '#ffd166', fontWeight: 900, whiteSpace: 'nowrap' }}>
                  ⚡ COMBO ×{teamCombo}
                </span>
              )}
            </div>
          </div>

          {/* Right HUD */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 10,
              pointerEvents: 'auto',
            }}
          >
            {!isSolo && (
              <div className="score-pill p2">
                <span>{p2Score}</span>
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
        </div>
      </div>

      {/* Bottom Quiz Deck */}
      <div className={`bio-quiz-deck ${isSolo ? 'solo' : ''}`}>
        {renderQuizPanel('P1', p1Q, p1Feedback)}
        {!isSolo && renderQuizPanel('P2', p2Q, p2Feedback)}
      </div>

      {result && <BioResultModal result={result} onRematch={handleRestart} onBackLobby={onExit} />}
    </div>
  );
}
