import { useEffect } from 'react'
import { useStore } from '../store'
import type { Topic, VerificationPoint, AgendaLevel, SourceItem, DispositionStatus, SourceCategory } from '../types'

const statusConfig = {
  pending: { label: '待核实', color: '#d97706', bg: '#fef3c7' },
  verified: { label: '已核实', color: '#059669', bg: '#d1fae5' },
  warning: { label: '需关注', color: '#dc2626', bg: '#fee2e2' },
}

const agendaAdvice: Record<AgendaLevel, { label: string; text: string; color: string }> = {
  urgent: {
    label: '一级预警 · 优先核实',
    text: '议题正在形成公共议程，涉政敏感且信息缺口较大，建议暂缓发稿，先组织核实关键问题，必要时上报值班主编。',
    color: '#dc2626',
  },
  alert: {
    label: '二级预警 · 补充核实',
    text: '议题有较强议程潜力，建议优先核实尚存疑问的要点，结合官方回应情况决定报道力度。',
    color: '#d97706',
  },
  watch: {
    label: '观察关注 · 持续监测',
    text: '议题目前热度可控，建议完成核心要点核实，并监测是否出现热度突变或新信息。',
    color: '#2563eb',
  },
  routine: {
    label: '常规监测 · 按流程判断',
    text: '议题信息较完整，可按正常选题判断流程决定是否跟进。',
    color: '#059669',
  },
}

const dispositionConfig: Record<DispositionStatus, { label: string; color: string; bg: string; icon: string }> = {
  pending_verify: { label: '待核实', color: '#b45309', bg: '#fffbeb', icon: '🔍' },
  contacted_official: { label: '已联系官方', color: '#1d4ed8', bg: '#eff6ff', icon: '📞' },
  ready_to_follow: { label: '可跟进', color: '#047857', bg: '#dcfce7', icon: '✅' },
  postponed: { label: '暂缓发稿', color: '#dc2626', bg: '#fee2e2', icon: '⏸' },
}

const dispositionOrder: DispositionStatus[] = ['pending_verify', 'contacted_official', 'ready_to_follow', 'postponed']

const noteCategoryMeta: Record<SourceCategory, { label: string; color: string; bg: string }> = {
  authoritative: { label: '权威发布摘记', color: '#1d4ed8', bg: '#eff6ff' },
  media: { label: '媒体报道摘记', color: '#0369a1', bg: '#f0f9ff' },
  doubt: { label: '网民质疑摘记', color: '#b45309', bg: '#fffbeb' },
  rumor: { label: '谣言澄清摘记', color: '#7c2d12', bg: '#fef2f2' },
}

function VerificationPointCard({
  topicId,
  point,
  onUpdate,
}: {
  topicId: string
  point: VerificationPoint
  onUpdate: (pointId: string, status: 'pending' | 'verified' | 'warning') => void
}) {
  const cfg = statusConfig[point.status]

  return (
    <div className="verification-point">
      <div className="vp-header">
        <span className="vp-label">{point.label}</span>
        <span className="vp-status" style={{ background: cfg.bg, color: cfg.color }}>
          {cfg.label}
        </span>
      </div>
      <p className="vp-desc">{point.description}</p>
      <div className="vp-actions">
        <button
          className={`vp-btn ${point.status === 'verified' ? 'active' : ''}`}
          onClick={() => onUpdate(point.id, 'verified')}
        >
          ✓ 已核实
        </button>
        <button
          className={`vp-btn warn ${point.status === 'warning' ? 'active' : ''}`}
          onClick={() => onUpdate(point.id, 'warning')}
        >
          ⚠ 需关注
        </button>
        <button
          className={`vp-btn pending ${point.status === 'pending' ? 'active' : ''}`}
          onClick={() => onUpdate(point.id, 'pending')}
        >
          ○ 待核实
        </button>
      </div>
    </div>
  )
}

function StarredSourceSummary({ sources }: { sources: SourceItem[] }) {
  const starred = sources.filter((s) => s.mark === 'starred')
  const read = sources.filter((s) => s.mark === 'read')
  const noted = sources.filter((s) => s.note && s.note.trim().length > 0)
  if (starred.length === 0 && read.length === 0 && noted.length === 0) return null
  return (
    <div className="starred-summary">
      <h4>📚 对比阅读标记摘要</h4>
      {starred.length > 0 && (
        <div className="starred-section">
          <div className="starred-head">★ 重点关注（{starred.length}）</div>
          <ul>
            {starred.map((s) => (
              <li key={s.id} title={s.source}>
                <span className={`src-cat cat-${s.category}`}>
                  {s.category === 'authoritative' && '权威'}
                  {s.category === 'media' && '媒体'}
                  {s.category === 'doubt' && '质疑'}
                  {s.category === 'rumor' && '澄清'}
                </span>
                <span className="src-title">{s.title}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="read-meta">
        ✓ 已读 {read.length} 条 · ★ 重点 {starred.length} 条 · 📝 摘记 {noted.length} 条 · 未读 {sources.length - starred.length - read.length} 条
      </div>
    </div>
  )
}

function NotesDigest({ sources }: { sources: SourceItem[] }) {
  const categories: SourceCategory[] = ['authoritative', 'media', 'doubt', 'rumor']
  const notesByCat: Record<SourceCategory, { source: SourceItem }[]> = {
    authoritative: [], media: [], doubt: [], rumor: [],
  }
  for (const s of sources) {
    if (s.note && s.note.trim().length > 0) {
      notesByCat[s.category].push({ source: s })
    }
  }
  const total = Object.values(notesByCat).reduce((s, arr) => s + arr.length, 0)
  if (total === 0) return null

  return (
    <div className="notes-digest">
      <h4>📝 核实摘记汇总（交接班参考，共 {total} 条）</h4>
      {categories.map((cat) => {
        const list = notesByCat[cat]
        if (list.length === 0) return null
        const meta = noteCategoryMeta[cat]
        return (
          <div key={cat} className="note-category">
            <div className="note-cat-title" style={{ background: meta.bg, color: meta.color }}>
              {meta.label}（{list.length}）
            </div>
            <ul>
              {list.map(({ source }) => (
                <li key={source.id} className="note-item">
                  <div className="note-item-head">
                    <strong>{source.title}</strong>
                    <span className="note-item-src">— {source.source}</span>
                  </div>
                  <div className="note-item-body">{source.note}</div>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}

function TopicDecisionHelper({ topic }: { topic: Topic }) {
  const { assessAgenda, setDisposition } = useStore()
  const agenda = assessAgenda(topic)

  const warningCount = topic.verificationPoints.filter((p) => p.status === 'warning').length
  const pendingCount = topic.verificationPoints.filter((p) => p.status === 'pending').length
  const verifiedCount = topic.verificationPoints.filter((p) => p.status === 'verified').length
  const total = topic.verificationPoints.length

  const starredAuthCount = topic.sources.filter(
    (s) => s.mark === 'starred' && (s.category === 'authoritative' || s.category === 'rumor')
  ).length
  const starredDoubtCount = topic.sources.filter(
    (s) => s.mark === 'starred' && s.category === 'doubt'
  ).length
  const readRatio =
    topic.sources.length > 0
      ? (topic.sources.filter((s) => s.mark === 'read' || s.mark === 'starred').length / topic.sources.length) * 100
      : 0

  let decision = ''
  let decisionColor = ''
  let decisionBg = ''
  let decisionExtra = ''

  if (agenda.level === 'urgent' && (warningCount >= 2 || !topic.hasOfficialResponse)) {
    decision = '🔴 建议暂缓发稿，优先核实关键信息'
    decisionColor = '#dc2626'
    decisionBg = 'linear-gradient(135deg,#fee2e2,#fef2f2)'
    decisionExtra = '议程评分：' + agenda.score + ' · 缺口严重度：' + topic.officialInfoGapSeverity
  } else if (starredDoubtCount >= 2 && starredAuthCount === 0 && warningCount >= 1) {
    decision = '🟠 网民质疑较多而权威回应不足，建议联系官方后再发稿'
    decisionColor = '#d97706'
    decisionBg = 'linear-gradient(135deg,#fef3c7,#fffbeb)'
    decisionExtra = '重点质疑 ' + starredDoubtCount + ' 条，权威来源重点 ' + starredAuthCount + ' 条'
  } else if (pendingCount >= total / 2 && readRatio < 50) {
    decision = '🟡 核实要点过半未确认，且对比阅读不足，建议补充后再判断'
    decisionColor = '#b45309'
    decisionBg = 'linear-gradient(135deg,#fef3c7,#f8fafc)'
    decisionExtra = '待核实 ' + pendingCount + '/' + total + ' · 信息阅读率 ' + Math.round(readRatio) + '%'
  } else if (verifiedCount >= total - 1 && topic.hasOfficialResponse && starredAuthCount >= 1) {
    decision = '🟢 信息基本完整、权威来源已确认，可以跟进报道'
    decisionColor = '#059669'
    decisionBg = 'linear-gradient(135deg,#d1fae5,#f0fdf4)'
    decisionExtra = '核实完成度高，且已标记重点权威来源'
  } else if (agenda.level === 'routine' && verifiedCount >= total / 2) {
    decision = '🟢 综合判断可按常规选题跟进'
    decisionColor = '#059669'
    decisionBg = 'linear-gradient(135deg,#d1fae5,#f0fdf4)'
    decisionExtra = '议程评分：' + agenda.score
  } else {
    decision = '🔵 结合具体情况判断是否跟进'
    decisionColor = '#2563eb'
    decisionBg = 'linear-gradient(135deg,#dbeafe,#eff6ff)'
    decisionExtra = '议程评分：' + agenda.score + ' · 已核实 ' + verifiedCount + '/' + total
  }

  const agendaCfg = agendaAdvice[agenda.level]
  const disp = topic.dispositionStatus
  return (
    <div className="tips-decision-stack">
      <div
        className="decision-box agenda-box"
        style={{
          borderLeft: `4px solid ${agendaCfg.color}`,
          background: agenda.level === 'urgent' ? '#fef2f2' : agenda.level === 'alert' ? '#fffbeb' : agenda.level === 'watch' ? '#eff6ff' : '#f0fdf4',
        }}
      >
        <div className="decision-label" style={{ color: agendaCfg.color }}>
          🎯 议程预警：{agendaCfg.label}（{agenda.score}分）
        </div>
        <div className="decision-text" style={{ color: agendaCfg.color }}>
          {agendaCfg.text}
        </div>
      </div>

      <div className="decision-box disposition-box">
        <div className="decision-label" style={{ color: '#334155' }}>
          🎛 选题处置阶段
        </div>
        <div className="disp-select-row">
          {dispositionOrder.map((k) => {
            const cfg = dispositionConfig[k]
            const active = disp === k
            return (
              <button
                key={k}
                className={`disp-step-btn ${active ? 'active' : ''}`}
                style={active ? { background: cfg.bg, color: cfg.color, borderColor: cfg.color } : {}}
                onClick={() => setDisposition(topic.id, active ? undefined : k)}
              >
                <span className="disp-step-icon">{cfg.icon}</span>
                <span className="disp-step-label">{cfg.label}</span>
              </button>
            )
          })}
        </div>
        {!disp && <div className="decision-extra">尚未分配处置阶段</div>}
      </div>

      <div className="decision-box" style={{ borderColor: decisionColor, background: decisionBg }}>
        <div className="decision-label" style={{ color: decisionColor }}>
          ✅ 选题判断建议
        </div>
        <div className="decision-text" style={{ color: decisionColor }}>{decision}</div>
        {decisionExtra && <div className="decision-extra" style={{ color: decisionColor }}>{decisionExtra}</div>}
        <div className="decision-stats">
          <span>已核实 {verifiedCount}/{total}</span>
          <span>需关注 {warningCount}</span>
          <span>待核实 {pendingCount}</span>
          <span>阅读率 {Math.round(readRatio)}%</span>
        </div>
      </div>
    </div>
  )
}

export default function TipsWindow() {
  const { selectedTopic, setSelectedTopicId, updateVerificationPoint } = useStore()

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.onTopicSelected((topicId) => {
        setSelectedTopicId(topicId)
      })
    }
  }, [setSelectedTopicId])

  return (
    <div className="window tips-window">
      <header className="window-header">
        <h1>编辑提示</h1>
        <div className="header-actions">
          <span className="subtitle">核实要点 + 选题判断 + 摘记汇总</span>
        </div>
      </header>

      {!selectedTopic ? (
        <div className="empty-state">
          <div className="empty-icon">📝</div>
          <h3>等待选题加载</h3>
          <p>
            选择话题后，此处将综合议程预警等级、核实要点进度、对比阅读标记结果，给出选题判断建议，
            并汇总所有来源的核实摘记供交接班参考。
          </p>
          <div className="tips-intro">
            <h4>判断维度：</h4>
            <ul>
              <li><strong>议程等级</strong>：综合热度、敏感度、信息缺口的加权评分</li>
              <li><strong>处置阶段</strong>：待核实 / 已联系官方 / 可跟进 / 暂缓发稿</li>
              <li><strong>核实要点</strong>：时间线、涉事主体、官方回应、多源交叉</li>
              <li><strong>对比阅读标记</strong>：是否读完权威来源、是否标记重点质疑</li>
              <li><strong>核实摘记</strong>：按权威/媒体/质疑/澄清分类汇总</li>
            </ul>
          </div>
        </div>
      ) : (
        <div className="tips-body">
          <div className="tips-topic-title">{selectedTopic.title}</div>

          {selectedTopic.officialInfoGap && (
            <div className={`gap-panel gap-panel-${selectedTopic.officialInfoGapSeverity}`}>
              <strong>
                🔴 官方信息缺口（
                {selectedTopic.officialInfoGapSeverity === 'critical' && '严重'}
                {selectedTopic.officialInfoGapSeverity === 'moderate' && '中度'}
                {selectedTopic.officialInfoGapSeverity === 'minor' && '轻微'}
                {selectedTopic.officialInfoGapSeverity === 'none' && '无'}
                ）：
              </strong>
              <p>{selectedTopic.officialInfoGap}</p>
            </div>
          )}

          <TopicDecisionHelper topic={selectedTopic} />
          <StarredSourceSummary sources={selectedTopic.sources} />
          <NotesDigest sources={selectedTopic.sources} />

          <div className="vp-list">
            <div className="vp-list-title">🧪 核实要点（点击按钮更新状态）</div>
            {selectedTopic.verificationPoints.map((p) => (
              <VerificationPointCard
                key={p.id}
                topicId={selectedTopic.id}
                point={p}
                onUpdate={(pointId, status) =>
                  updateVerificationPoint(selectedTopic.id, pointId, status)
                }
              />
            ))}
          </div>

          <div className="editor-reminder">
            <h4>📌 编辑工作流程建议</h4>
            <ol>
              <li>先看「对比阅读」中的权威发布和谣言澄清，标记重点来源并写核实摘记</li>
              <li>逐一核对本页的核实要点，更新为"已核实"或"需关注"</li>
              <li>对于被标为"重点关注"的网民质疑，协调记者补充采访或联系官方</li>
              <li>在处置阶段面板选择当前阶段（待核实→联系官方→可跟进/暂缓）</li>
              <li>结合选题判断建议和摘记汇总，决定是否跟进及报道力度；交接班时摘记可无缝传递</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  )
}
