import { useMemo, useState } from 'react';
import { BookOpen, PlusCircle, Sparkles, Trash2, X } from 'lucide-react';
import { IMMUNE_QUESTIONS, parseCustomBioQuestions } from '../data/immuneData';
import type { BioStage, ImmuneQuestion } from '../types/bio';

interface BioQuestionModalProps {
  initialStage: BioStage;
  customQuestions: ImmuneQuestion[];
  onSaveCustom: (next: ImmuneQuestion[]) => void;
  onClose: () => void;
}

const SAMPLE_LINES: Record<BioStage, string> = {
  junior: [
    '人体消化和吸收营养物质的主要器官是？ | 小肠 | 胃 | 口腔 | 大肠 | 小肠很长且内表面有皱襞和绒毛，是消化吸收的主要场所。',
    '植物蒸腾作用散失水分的“门户”是？ | 气孔 | 表皮细胞 | 叶脉 | 叶肉 | 气孔由一对半月形保卫细胞围成，控制水分散失和气体交换。',
  ].join('\n'),
  senior: [
    '细胞膜流动镶嵌模型的基本支架是？ | 磷脂双分子层 | 蛋白质分子 | 糖蛋白 | 胆固醇 | 磷脂双分子层构成生物膜的基本支架，具有流动性。',
    '人体剧烈运动时骨骼肌无氧呼吸的产物是？ | 乳酸 | 酒精和二氧化碳 | 二氧化碳和水 | 丙酮酸 | 人体细胞无氧呼吸只产生乳酸，不产生 CO₂。',
  ].join('\n'),
};

export function BioQuestionModal({
  initialStage,
  customQuestions,
  onSaveCustom,
  onClose,
}: BioQuestionModalProps) {
  const [stageTab, setStageTab] = useState<BioStage>(initialStage);
  const [rawText, setRawText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const parsedPreview = useMemo(
    () => parseCustomBioQuestions(rawText, stageTab),
    [rawText, stageTab],
  );

  const builtInForStage = useMemo(
    () => IMMUNE_QUESTIONS.filter((q) => q.stage === stageTab),
    [stageTab],
  );
  const customForStage = useMemo(
    () => customQuestions.filter((q) => q.stage === stageTab),
    [customQuestions, stageTab],
  );

  const handleImport = () => {
    if (parsedPreview.length === 0) {
      setNotice('未识别到有效题目，请按「题目 | 正确答案 | 干扰1 | 干扰2 | 干扰3 | 解析」格式粘贴。');
      return;
    }
    onSaveCustom([...parsedPreview, ...customQuestions]);
    setRawText('');
    setNotice(`成功导入 ${parsedPreview.length} 道${stageTab === 'junior' ? '初中' : '高中'}自定义题目！`);
  };

  const handleClearStageCustom = () => {
    onSaveCustom(customQuestions.filter((q) => q.stage !== stageTab));
    setNotice(`已清空${stageTab === 'junior' ? '初中' : '高中'}自定义题目，保留内置教材题库。`);
  };

  return (
    <div className="bio-modal-backdrop" onClick={onClose}>
      <div className="bio-studio-card" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: 12,
            flexShrink: 0,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '1.28rem', color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={20} color="#00d9ff" /> 生物课堂题库工坊（免疫防线大作战）
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-sub)' }}>
              内置人教版初中 22 题 + 高中 22 题，支持老师一键粘贴本节课随堂练习题（纯本地保存，断网可用）
            </p>
          </div>
          <button type="button" className="icon-chip" onClick={onClose} aria-label="关闭题库工坊">
            <X size={16} /> 关闭
          </button>
        </div>

        {/* Stage Switch Pills */}
        <div className="bio-pill-group">
          <button
            type="button"
            className={`bio-pill ${stageTab === 'junior' ? 'active' : ''}`}
            onClick={() => setStageTab('junior')}
          >
            🌱 初中生物（内置 22 题 + 自定义 {customQuestions.filter((q) => q.stage === 'junior').length} 题）
          </button>
          <button
            type="button"
            className={`bio-pill ${stageTab === 'senior' ? 'active-cyan' : ''}`}
            onClick={() => setStageTab('senior')}
          >
            🧬 高中生物（内置 22 题 + 自定义 {customQuestions.filter((q) => q.stage === 'senior').length} 题）
          </button>
        </div>

        <div className="bio-studio-body">
          {/* Left: Teacher Batch Paste */}
          <div className="bio-studio-col">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <strong style={{ fontSize: '0.88rem', color: '#8affd4' }}>
                粘贴自定义选择题（每行 1 题）
              </strong>
              <button
                type="button"
                className="icon-chip"
                onClick={() => setRawText(SAMPLE_LINES[stageTab])}
              >
                <Sparkles size={13} /> 填入示例
              </button>
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
              格式：<code>题目 | 正确答案 | 干扰1 | 干扰2 | 干扰3 | 一句话解析(可选)</code>
            </div>
            <textarea
              className="bio-studio-textarea"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={SAMPLE_LINES[stageTab]}
            />
            {notice && (
              <div style={{ fontSize: '0.8rem', color: '#8affd4', fontWeight: 700 }}>{notice}</div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--bio-cyan)' }}>
                实时识别：{parsedPreview.length} 道有效题
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                {customForStage.length > 0 && (
                  <button type="button" className="bio-btn-secondary" onClick={handleClearStageCustom}>
                    <Trash2 size={15} /> 清空自建题
                  </button>
                )}
                <button type="button" className="bio-btn-primary" onClick={handleImport}>
                  <PlusCircle size={16} /> 导入到{stageTab === 'junior' ? '初中' : '高中'}题库
                </button>
              </div>
            </div>
          </div>

          {/* Right: Preview Active Questions */}
          <div className="bio-studio-col">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: '0.88rem', color: '#e6f7ff' }}>
                当前生效题库（共 {customForStage.length + builtInForStage.length} 题）
              </strong>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                对战时自动随机打乱选项顺序
              </span>
            </div>

            <div className="bio-q-list">
              {customForStage.map((q) => (
                <div
                  key={q.id}
                  className="bio-q-item"
                  style={{ borderColor: 'rgba(0, 245, 160, 0.45)', background: 'rgba(0, 245, 160, 0.08)' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ fontSize: '0.72rem', color: '#8affd4', fontWeight: 800 }}>
                      ★ 老师自建题
                    </span>
                    <span style={{ fontSize: '0.74rem', color: '#8affd4', fontWeight: 800 }}>
                      答：{q.answer}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#fff' }}>{q.question}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-sub)' }}>💡 {q.explanation}</div>
                </div>
              ))}

              {builtInForStage.map((q, idx) => (
                <div key={q.id} className="bio-q-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--bio-cyan)', fontWeight: 700 }}>
                      #{idx + 1} · {q.topic}
                    </span>
                    <span style={{ fontSize: '0.74rem', color: '#8affd4', fontWeight: 800 }}>
                      答：{q.answer}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#fff' }}>{q.question}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-sub)' }}>💡 {q.explanation}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
