import { Home, RotateCcw, Trophy } from 'lucide-react';
import type { BioMatchResult } from '../types/bio';

interface BioResultModalProps {
  result: BioMatchResult;
  onRematch: () => void;
  onBackLobby: () => void;
}

export function BioResultModal({ result, onRematch, onBackLobby }: BioResultModalProps) {
  const isSolo = result.playerCount === '1p';
  const showSecond = !isSolo || result.mode === 'dna';
  const p1Acc =
    result.p1Correct + result.p1Wrong > 0
      ? Math.round((result.p1Correct / (result.p1Correct + result.p1Wrong)) * 100)
      : 0;
  const p2Acc =
    result.p2Correct + result.p2Wrong > 0
      ? Math.round((result.p2Correct / (result.p2Correct + result.p2Wrong)) * 100)
      : 0;

  return (
    <div className="bio-modal-backdrop">
      <div className="bio-result-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: 14,
          }}
        >
          <div>
            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(1.65rem, 3vw, 2.35rem)',
                color: '#fff',
              }}
            >
              {result.headline}
            </h2>
            <p style={{ margin: '4px 0 0', color: 'var(--text-sub)', fontSize: '0.9rem' }}>
              {result.subline} · 用时 {result.durationSec}s
            </p>
          </div>
          <Trophy size={42} color="#ffd166" />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: showSecond ? '1fr 1fr' : '1fr',
            gap: 12,
          }}
        >
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 12,
              background: 'rgba(255, 92, 138, 0.08)',
              border: '1px solid rgba(255, 92, 138, 0.35)',
            }}
          >
            <strong style={{ color: 'var(--p1-color)' }}>
              {isSolo ? '单人实验员 · P1' : 'P1 · 珊瑚荧光队'}
            </strong>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 6, fontSize: '0.88rem', color: 'var(--text-sub)' }}>
              <span>积分 <strong style={{ color: '#fff' }}>{result.p1Score}</strong></span>
              <span>答对 <strong style={{ color: '#fff' }}>{result.p1Correct}</strong></span>
              <span>最高连击 <strong style={{ color: '#fff' }}>×{result.p1MaxCombo}</strong></span>
              <span>正确率 <strong style={{ color: '#fff' }}>{p1Acc}%</strong></span>
            </div>
          </div>

          {showSecond && (
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 12,
                background: 'rgba(0, 245, 160, 0.08)',
                border: '1px solid rgba(0, 245, 160, 0.35)',
              }}
            >
              <strong style={{ color: 'var(--p2-color)' }}>
                {isSolo ? 'AI 基因引擎' : 'P2 · 翡翠荧光队'}
              </strong>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 6, fontSize: '0.88rem', color: 'var(--text-sub)' }}>
                <span>积分 <strong style={{ color: '#fff' }}>{result.p2Score}</strong></span>
                <span>答对 <strong style={{ color: '#fff' }}>{result.p2Correct}</strong></span>
                <span>最高连击 <strong style={{ color: '#fff' }}>×{result.p2MaxCombo}</strong></span>
                <span>正确率 <strong style={{ color: '#fff' }}>{p2Acc}%</strong></span>
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: 'var(--bio-gold)', fontSize: '0.94rem' }}>
            <span>本局错题讲评复盘（名师一句话纠偏）</span>
            <span>{result.mistakes.length > 0 ? `共 ${result.mistakes.length} 处易错点` : '全对通关 · 零失误！'}</span>
          </div>

          {result.mistakes.length > 0 ? (
            <div className="bio-mistake-list">
              {result.mistakes.slice(0, 8).map((m) => (
                <div key={m.id} className="bio-mistake-row">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                    <strong style={{ color: '#fff', fontSize: '0.94rem' }}>{m.prompt}</strong>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.76rem',
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: 'rgba(0, 245, 160, 0.16)',
                        color: '#9effdc',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      正解：{m.correctAnswer}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#ffd8e2', lineHeight: 1.4 }}>
                    💡 {m.explanation}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                background: 'rgba(0, 245, 160, 0.1)',
                border: '1px solid rgba(0, 245, 160, 0.35)',
                color: '#b4ffe4',
                fontSize: '0.88rem',
              }}
            >
              太强了！本局所有生物考点全部准确命中，可以尝试切换「困难」档或体验其他生物玩法！
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button type="button" className="bio-btn-secondary" onClick={onBackLobby}>
            <Home size={16} /> 返回实验室大厅
          </button>
          <button type="button" className="bio-btn-primary" onClick={onRematch}>
            <RotateCcw size={16} /> 再来一局
          </button>
        </div>
      </div>
    </div>
  );
}
