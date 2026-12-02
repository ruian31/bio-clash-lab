import { BookOpen, Maximize2, Play, Users, User, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { ANATOMY_DIAGRAMS } from '../data/anatomyData';
import { SORT_DECKS } from '../data/sortData';
import { CHAIN_TOPICS } from '../data/chainData';
import { IMMUNE_QUESTIONS } from '../data/immuneData';
import type { BioMode, BioSettings, BioStage, ImmuneQuestion } from '../types/bio';
import '../styles/lab-lobby.css';

interface BioLobbyProps {
  settings: BioSettings;
  customQuestions: ImmuneQuestion[];
  onChange: (patch: Partial<BioSettings>) => void;
  onChangeStage: (stage: BioStage) => void;
  onStart: () => void;
  onOpenQuestionStudio: () => void;
}

interface ModeCardMeta {
  id: BioMode;
  icon: string;
  tag: string;
  name: string;
  desc: string;
  meta: string;
  accent: string;
  glow: string;
}

const MODE_CARDS: ModeCardMeta[] = [
  {
    id: 'anatomy',
    icon: '🔬',
    tag: '识图抢答',
    name: '识图极速点杀',
    desc: '根据功能线索，在植物细胞、动物细胞或人体心脏荧光图谱上精准点杀对应结构！',
    meta: '3套交互解剖SVG · 双学段提示',
    accent: '#00f5a0',
    glow: 'rgba(0, 245, 160, 0.3)',
  },
  {
    id: 'sort',
    icon: '⚖️',
    tag: '易混辨析',
    name: '生物极速分拣',
    desc: '左右滑动或点选分类槽，专治动静血、原真核、有丝减数等高频易错大坑！',
    meta: '6套高坑卡组 · 即时教材纠错',
    accent: '#ffd166',
    glow: 'rgba(255, 209, 102, 0.28)',
  },
  {
    id: 'chain',
    icon: '⛓️',
    tag: '顺序拼装',
    name: '生命通路拼装',
    desc: '按先后顺序点亮 1→5 荧光通路：食物链、体循环、分泌蛋白、有丝分裂与中心法则。',
    meta: '6条核心通路 · 难度分级提示',
    accent: '#00d9ff',
    glow: 'rgba(0, 217, 255, 0.3)',
  },
  {
    id: 'immune',
    icon: '🧬',
    tag: '联防BOSS',
    name: '免疫防线大作战',
    desc: '双人化身 B/T 免疫细胞答题发射追踪 Y 形抗体导弹，击退变异病毒脉冲保卫人体！',
    meta: '60fps血管战场 · 支持自定义题库',
    accent: '#ff5c8a',
    glow: 'rgba(255, 92, 138, 0.32)',
  },
  {
    id: 'dna',
    icon: '🧪',
    tag: '双螺旋竞速',
    name: 'DNA 碱基极速配对',
    desc: '60fps 荧光双螺旋轨道竞速！支持 DNA 复制（A↔T）与 mRNA 转录（A→U）双规则。',
    meta: '氢键粒子特效 · 单人挑战AI',
    accent: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.32)',
  },
];

export function BioLobby({
  settings,
  customQuestions,
  onChange,
  onChangeStage,
  onStart,
  onOpenQuestionStudio,
}: BioLobbyProps) {
  const stageDecks = SORT_DECKS.filter((d) => d.stage === settings.stage);
  const stageChains = CHAIN_TOPICS.filter((c) => c.stage === settings.stage);
  const builtInCount = IMMUNE_QUESTIONS.filter((q) => q.stage === settings.stage).length;
  const customStageCount = customQuestions.filter((q) => q.stage === settings.stage).length;

  const currentModeCard = MODE_CARDS.find((m) => m.id === settings.mode) ?? MODE_CARDS[0];

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  const getContextSummary = () => {
    if (settings.mode === 'anatomy') {
      const diag = ANATOMY_DIAGRAMS.find((d) => d.id === settings.diagramId) ?? ANATOMY_DIAGRAMS[0];
      return `${diag.title} · ${settings.roundDurationSec}s`;
    }
    if (settings.mode === 'sort') {
      const deck = SORT_DECKS.find((d) => d.id === settings.sortDeckId) ?? stageDecks[0];
      return `${deck.title} · ${settings.roundDurationSec}s`;
    }
    if (settings.mode === 'chain') {
      const chain = CHAIN_TOPICS.find((c) => c.id === settings.chainId) ?? stageChains[0];
      return `起始通路：${chain.title} · ${settings.roundDurationSec}s`;
    }
    if (settings.mode === 'immune') {
      return `病毒 BOSS ${settings.bossHp} HP · 题库 ${builtInCount + customStageCount} 题`;
    }
    return `${settings.dnaRule === 'transcription' ? 'mRNA 转录 (A→U)' : 'DNA 复制 (A↔T / C↔G)'} · ${
      settings.difficulty === 'hard' ? '32 bp' : '24 bp'
    }`;
  };

  return (
    <div className="bio-lobby-shell">
      {/* Single-Line Top Header */}
      <header className="bio-lobby-header">
        <div className="bio-brand-block">
          <div className="bio-brand-emblem">🧬</div>
          <div>
            <h1 className="bio-brand-title">BIO CLASH LAB · 生物荧光实验室对战</h1>
            <p className="bio-brand-sub">
              希沃大屏多点触控课堂版 · 覆盖人教版初中 / 高中生物五大专项玩法 · 100% 离线可用
            </p>
          </div>
        </div>

        <div className="lobby-tools">
          <button
            type="button"
            className="lobby-tool-btn accent"
            onClick={onOpenQuestionStudio}
          >
            <BookOpen size={15} /> 自定义题库 ({builtInCount + customStageCount})
          </button>
          <button
            type="button"
            className={`lobby-tool-btn ${settings.bgmEnabled ? 'active' : ''}`}
            onClick={() => onChange({ bgmEnabled: !settings.bgmEnabled })}
          >
            {settings.bgmEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            BGM
          </button>
          <button
            type="button"
            className={`lobby-tool-btn ${settings.sfxEnabled ? 'active' : ''}`}
            onClick={() => onChange({ sfxEnabled: !settings.sfxEnabled })}
          >
            <Sparkles size={15} /> 音效{settings.sfxEnabled ? '开' : '关'}
          </button>
          <button type="button" className="lobby-tool-btn" onClick={toggleFullscreen}>
            <Maximize2 size={15} /> 全屏
          </button>
        </div>
      </header>

      {/* 5 Distinct Biology Gameplay Modes */}
      <section className="bio-mode-grid" aria-label="生物对战模式选择">
        {MODE_CARDS.map((card) => {
          const selected = settings.mode === card.id;
          return (
            <button
              key={card.id}
              type="button"
              className={`bio-mode-card ${selected ? 'selected' : ''}`}
              style={
                {
                  '--mode-accent': card.accent,
                  '--mode-glow': card.glow,
                } as React.CSSProperties
              }
              onClick={() => onChange({ mode: card.id })}
            >
              <div className="bio-mode-top">
                <span className="bio-mode-icon">{card.icon}</span>
                <span className="bio-mode-tag">{card.tag}</span>
              </div>
              <div className="bio-mode-name">{card.name}</div>
              <div className="bio-mode-desc">{card.desc}</div>
              <div className="bio-mode-meta">{card.meta}</div>
            </button>
          );
        })}
      </section>

      {/* 2-Column Configuration Console */}
      <section className="bio-config-grid">
        {/* Left: Core Classroom Settings */}
        <div className="bio-config-panel">
          <div className="bio-panel-heading">
            <span>⚙️ 课堂基础设定</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--bio-cyan)' }}>
              全模式通用
            </span>
          </div>

          <div className="bio-field-row">
            <div className="bio-field-label">
              <span>学段与教材深度</span>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>切换自动联动卡组与题库</span>
            </div>
            <div className="bio-pill-group">
              <button
                type="button"
                className={`bio-pill ${settings.stage === 'junior' ? 'active' : ''}`}
                onClick={() => onChangeStage('junior')}
              >
                🌱 初中生物（七/八年级）
              </button>
              <button
                type="button"
                className={`bio-pill ${settings.stage === 'senior' ? 'active-cyan' : ''}`}
                onClick={() => onChangeStage('senior')}
              >
                🧬 高中生物（必修1/2/选择性必修）
              </button>
            </div>
          </div>

          <div className="bio-field-row">
            <div className="bio-field-label">
              <span>对战人数</span>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>希沃大屏推荐 2P 同屏触控</span>
            </div>
            <div className="bio-pill-group">
              <button
                type="button"
                className={`bio-pill ${settings.playerCount === '2p' ? 'active' : ''}`}
                onClick={() => onChange({ playerCount: '2p' })}
              >
                <Users size={15} /> 双人同屏 2P（分屏对抗/联防）
              </button>
              <button
                type="button"
                className={`bio-pill ${settings.playerCount === '1p' ? 'active-cyan' : ''}`}
                onClick={() => onChange({ playerCount: '1p' })}
              >
                <User size={15} /> 单人练习 1P（独享大视口）
              </button>
            </div>
          </div>

          <div className="bio-field-row">
            <div className="bio-field-label">
              <span>挑战难度</span>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>影响隐藏提示、扣分与 BOSS 攻速</span>
            </div>
            <div className="bio-pill-group">
              <button
                type="button"
                className={`bio-pill ${settings.difficulty === 'normal' ? 'active' : ''}`}
                onClick={() => onChange({ difficulty: 'normal' })}
              >
                🧪 标准课堂模式
              </button>
              <button
                type="button"
                className={`bio-pill ${settings.difficulty === 'hard' ? 'active-cyan' : ''}`}
                onClick={() => onChange({ difficulty: 'hard' })}
              >
                🔥 困难冲刺模式
              </button>
            </div>
          </div>
        </div>

        {/* Right: Mode-Specific Experiment Selector */}
        <div className="bio-config-panel">
          <div className="bio-panel-heading">
            <span>
              {currentModeCard.icon} {currentModeCard.name} · 专属实验配置
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--bio-emerald)' }}>
              {settings.stage === 'junior' ? 'JUNIOR HIGH' : 'SENIOR HIGH'}
            </span>
          </div>

          {settings.mode === 'anatomy' && (
            <>
              <div className="bio-field-row">
                <div className="bio-field-label">
                  <span>选择交互式荧光解剖图谱</span>
                  <span style={{ color: 'var(--text-muted)' }}>每套 7 大高频结构 · 遵循教材镜像</span>
                </div>
                <div className="bio-topic-card-list">
                  {ANATOMY_DIAGRAMS.map((diag) => (
                    <button
                      key={diag.id}
                      type="button"
                      className={`bio-topic-btn ${settings.diagramId === diag.id ? 'active' : ''}`}
                      onClick={() => onChange({ diagramId: diag.id })}
                    >
                      <strong style={{ color: '#fff', fontSize: '0.94rem' }}>{diag.title}</strong>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-sub)', lineHeight: 1.35 }}>
                        {diag.description}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="bio-field-row">
                <div className="bio-field-label"><span>对局时长</span></div>
                <div className="bio-pill-group">
                  {[45, 60, 90].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      className={`bio-pill ${settings.roundDurationSec === sec ? 'active' : ''}`}
                      onClick={() => onChange({ roundDurationSec: sec })}
                    >
                      ⏱ {sec} 秒
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {settings.mode === 'sort' && (
            <>
              <div className="bio-field-row">
                <div className="bio-field-label">
                  <span>选择{settings.stage === 'junior' ? '初中' : '高中'}高频易混分拣卡组</span>
                  <span style={{ color: 'var(--text-muted)' }}>支持触屏滑动 + 直接点击</span>
                </div>
                <div className="bio-topic-card-list">
                  {stageDecks.map((deck) => (
                    <button
                      key={deck.id}
                      type="button"
                      className={`bio-topic-btn ${settings.sortDeckId === deck.id ? 'active' : ''}`}
                      onClick={() => onChange({ sortDeckId: deck.id })}
                    >
                      <strong style={{ color: '#fff', fontSize: '0.94rem' }}>{deck.title}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-sub)' }}>
                        {deck.leftBucket.title} ⇄ {deck.rightBucket.title}（{deck.items.length} 卡）
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="bio-field-row">
                <div className="bio-field-label"><span>对局时长</span></div>
                <div className="bio-pill-group">
                  {[45, 60, 90].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      className={`bio-pill ${settings.roundDurationSec === sec ? 'active' : ''}`}
                      onClick={() => onChange({ roundDurationSec: sec })}
                    >
                      ⏱ {sec} 秒
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {settings.mode === 'chain' && (
            <>
              <div className="bio-field-row">
                <div className="bio-field-label">
                  <span>选择起始生命通路（贯通后自动轮换本学段其余通路）</span>
                </div>
                <div className="bio-topic-card-list">
                  {stageChains.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      className={`bio-topic-btn ${settings.chainId === topic.id ? 'active' : ''}`}
                      onClick={() => onChange({ chainId: topic.id })}
                    >
                      <span style={{ fontSize: '0.72rem', color: 'var(--bio-cyan)', fontWeight: 800 }}>
                        {topic.category}
                      </span>
                      <strong style={{ color: '#fff', fontSize: '0.92rem' }}>{topic.title}</strong>
                    </button>
                  ))}
                </div>
              </div>
              <div className="bio-field-row">
                <div className="bio-field-label"><span>对局时长</span></div>
                <div className="bio-pill-group">
                  {[60, 90, 120].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      className={`bio-pill ${settings.roundDurationSec === sec ? 'active' : ''}`}
                      onClick={() => onChange({ roundDurationSec: sec })}
                    >
                      ⏱ {sec} 秒
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {settings.mode === 'immune' && (
            <>
              <div className="bio-field-row">
                <div className="bio-field-label">
                  <span>变异病毒 BOSS 血量</span>
                  <span style={{ color: 'var(--text-muted)' }}>血量越高，适合越长课堂接力</span>
                </div>
                <div className="bio-pill-group">
                  {[
                    { hp: 1600, label: '快速体验 (1600 HP)' },
                    { hp: 2400, label: '标准团战 (2400 HP)' },
                    { hp: 3600, label: '终极变异体 (3600 HP)' },
                  ].map((opt) => (
                    <button
                      key={opt.hp}
                      type="button"
                      className={`bio-pill ${settings.bossHp === opt.hp ? 'active' : ''}`}
                      onClick={() => onChange({ bossHp: opt.hp })}
                    >
                      🦠 {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'rgba(0, 217, 255, 0.08)',
                  border: '1px solid rgba(0, 217, 255, 0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div style={{ fontSize: '0.84rem', color: '#d8f6ff', lineHeight: 1.45 }}>
                  当前生效题库：<strong>内置 {builtInCount} 题</strong>
                  {customStageCount > 0 ? ` + 老师自建 ${customStageCount} 题` : ''}。
                  点击右侧按钮可一键导入本节课随堂选择题。
                </div>
                <button
                  type="button"
                  className="bio-btn-secondary"
                  style={{ whiteSpace: 'nowrap', padding: '8px 14px', fontSize: '0.84rem' }}
                  onClick={onOpenQuestionStudio}
                >
                  管理题库
                </button>
              </div>
            </>
          )}

          {settings.mode === 'dna' && (
            <>
              <div className="bio-field-row">
                <div className="bio-field-label">
                  <span>选择分子遗传配对规则</span>
                  <span style={{ color: 'var(--text-muted)' }}>自动切换 T / U 碱基按键</span>
                </div>
                <div className="bio-topic-card-list">
                  <button
                    type="button"
                    className={`bio-topic-btn ${settings.dnaRule === 'replication' ? 'active' : ''}`}
                    onClick={() => onChange({ dnaRule: 'replication' })}
                  >
                    <strong style={{ color: '#fff', fontSize: '0.96rem' }}>
                      🧬 DNA 半保留复制模式
                    </strong>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-sub)' }}>
                      规则：A ↔ T（2氢键）· C ↔ G（3氢键），初中/高中通用
                    </span>
                  </button>
                  <button
                    type="button"
                    className={`bio-topic-btn ${settings.dnaRule === 'transcription' ? 'active' : ''}`}
                    onClick={() => onChange({ dnaRule: 'transcription' })}
                  >
                    <strong style={{ color: '#fff', fontSize: '0.96rem' }}>
                      ⚡ mRNA 转录合成模式（高阶）
                    </strong>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-sub)' }}>
                      规则：A → U · T → A · C ↔ G（高频陷阱：RNA 用尿嘧啶 U 替代 T！）
                    </span>
                  </button>
                </div>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-sub)', lineHeight: 1.5 }}>
                💡 2P 模式为左右分屏同链竞速；1P 模式由「AI 聚合酶引擎」作为底部陪跑对手，实时对比合成速度与氢键配对准确率！
              </div>
            </>
          )}
        </div>
      </section>

      {/* Bottom Launch CTA Bar */}
      <footer className="bio-launch-bar">
        <div className="bio-launch-summary">
          <div style={{ fontSize: '0.96rem', fontWeight: 900, color: '#fff' }}>
            已选：{currentModeCard.icon} {currentModeCard.name} ·{' '}
            <span style={{ color: 'var(--bio-emerald)' }}>
              {settings.stage === 'junior' ? '初中生物' : '高中生物'}
            </span>{' '}
            ·{' '}
            <span style={{ color: 'var(--bio-cyan)' }}>
              {settings.playerCount === '2p' ? '双人 2P' : '单人 1P'}
            </span>
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-sub)' }}>
            {getContextSummary()} ｜ 赛后自动生成【生物错题讲评复盘榜】方便课堂投影讲解
          </div>
        </div>

        <button type="button" className="bio-launch-cta" onClick={onStart}>
          <Play size={20} fill="currentColor" /> 启动荧光实验对战
        </button>
      </footer>
    </div>
  );
}
