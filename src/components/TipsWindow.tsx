import { useEffect } from 'react'
import { useStore } from '../store'
import type { Topic, VerificationPoint } from '../types'

const statusConfig = {
  pending: { label: '待核实', color: '#d97706', bg: '#fef3c7' },
  verified: { label: '已核实', color: '#059669', bg: '#d1fae5' },
  warning: { label: '需关注', color: '#dc2626', bg: '#fee2e2' },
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

function TopicDecisionHelper({ topic }: { topic: Topic }) {
  const warningCount = topic.verificationPoints.filter((p) => p.status === 'warning').length
  const pendingCount = topic.verificationPoints.filter((p) => p.status === 'pending').length
  const verifiedCount = topic.verificationPoints.filter((p) => p.status === 'verified').length
  const total = topic.verificationPoints.length

  let decision = ''
  let decisionColor = ''
  let decisionBg = ''

  if (warningCount >= 2 || (!topic.hasOfficialResponse && topic.sensitivity === 'high')) {
    decision = '建议暂缓发稿，优先核实关键信息'
    decisionColor = '#dc2626'
    decisionBg = '#fee2e2'
  } else if (pendingCount >= total / 2) {
    decision = '建议补充核实后再做判断'
    decisionColor = '#d97706'
    decisionBg = '#fef3c7'
  } else if (verifiedCount >= total - 1 && topic.hasOfficialResponse) {
    decision = '信息基本完整，可以跟进报道'
    decisionColor = '#059669'
    decisionBg = '#d1fae5'
  } else {
    decision = '根据具体情况判断是否跟进'
    decisionColor = '#2563eb'
    decisionBg = '#dbeafe'
  }

  return (
    <div className="decision-box" style={{ borderColor: decisionColor, background: decisionBg }}>
      <div className="decision-label" style={{ color: decisionColor }}>选题判断建议</div>
      <div className="decision-text" style={{ color: decisionColor }}>{decision}</div>
      <div className="decision-stats">
        <span>已核实 {verifiedCount}/{total}</span>
        <span>需关注 {warningCount}</span>
        <span>待核实 {pendingCount}</span>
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
          <span className="subtitle">核实要点提醒</span>
        </div>
      </header>

      {!selectedTopic ? (
        <div className="empty-state">
          <div className="empty-icon">📝</div>
          <h3>等待选题加载</h3>
          <p>选择话题后，此处将列出需要核实的关键要点，并根据核实情况给出选题判断建议。</p>
          <div className="tips-intro">
            <h4>核实维度说明：</h4>
            <ul>
              <li><strong>时间线完整性</strong>：事件起承转合是否有明确时间节点</li>
              <li><strong>涉事主体确认</strong>：涉及的机构、个人身份是否可靠</li>
              <li><strong>正式回应情况</strong>：官方是否通过正规渠道回应</li>
              <li><strong>多源交叉验证</strong>：核心信息是否有多个独立来源</li>
            </ul>
          </div>
        </div>
      ) : (
        <div className="tips-body">
          <div className="tips-topic-title">{selectedTopic.title}</div>

          <TopicDecisionHelper topic={selectedTopic} />

          <div className="vp-list">
            {selectedTopic.verificationPoints.map((p) => (
              <VerificationPointCard
                key={p.id}
                topicId={selectedTopic.id}
                point={p}
                onUpdate={(pointId, status) => updateVerificationPoint(selectedTopic.id, pointId, status)}
              />
            ))}
          </div>

          <div className="editor-reminder">
            <h4>📌 编辑工作流程建议</h4>
            <ol>
              <li>先看「对比阅读」中的官方回应和权威来源</li>
              <li>逐一核对本页列出的核实要点并标记状态</li>
              <li>对"需关注"的要点，协调记者补充采访或联系信源</li>
              <li>结合选题判断建议，决定是否跟进及报道力度</li>
              <li>如涉政敏感且官方信息缺口较大，建议暂缓发稿并上报</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  )
}
