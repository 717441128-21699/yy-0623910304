import { useEffect } from 'react'
import { useStore } from '../store'
import type { SourceCategory, SourceItem, Topic } from '../types'

const columnConfig: Record<SourceCategory, { title: string; color: string; bg: string }> = {
  authoritative: { title: '权威发布', color: '#1d4ed8', bg: '#eff6ff' },
  media: { title: '媒体报道', color: '#0369a1', bg: '#f0f9ff' },
  doubt: { title: '网民质疑', color: '#b45309', bg: '#fffbeb' },
  rumor: { title: '谣言澄清', color: '#7c2d12', bg: '#fef2f2' },
}

function SourceCard({ item }: { item: SourceItem }) {
  return (
    <div className="source-card">
      <div className="source-card-header">
        <span className="source-name">{item.source}</span>
        <span className="source-time">{item.time}</span>
      </div>
      <h4 className="source-title">{item.title}</h4>
      <p className="source-content">{item.content}</p>
    </div>
  )
}

function SourceColumn({ category, sources }: { category: SourceCategory; sources: SourceItem[] }) {
  const config = columnConfig[category]
  return (
    <div className="source-column">
      <div className="column-header" style={{ background: config.bg, borderColor: config.color }}>
        <span className="column-title" style={{ color: config.color }}>{config.title}</span>
        <span className="column-count">{sources.length} 条</span>
      </div>
      <div className="column-body">
        {sources.length === 0 ? (
          <div className="empty-column">暂无该类信息</div>
        ) : (
          sources.map((s) => <SourceCard key={s.id} item={s} />)
        )}
      </div>
    </div>
  )
}

function TopicHeader({ topic }: { topic: Topic }) {
  const sensLabels = { high: '高敏感', medium: '中敏感', low: '低敏感' }
  const trendLabels = { rising: '持续发酵', stable: '走势平稳', declining: '热度下降' }
  const sensColors = { high: '#dc2626', medium: '#d97706', low: '#059669' }

  return (
    <div className="compare-topic-header">
      <div>
        <h2 className="compare-topic-title">{topic.title}</h2>
        <div className="compare-topic-meta">
          <span style={{ color: sensColors[topic.sensitivity], fontWeight: 600 }}>
            {sensLabels[topic.sensitivity]}
          </span>
          <span className="meta-dot">·</span>
          <span>{trendLabels[topic.trend]}</span>
          <span className="meta-dot">·</span>
          <span>新增报道 {topic.newReports} 篇</span>
          <span className="meta-dot">·</span>
          <span>自媒体跟进 {topic.selfMediaFollowUps} 篇</span>
          <span className="meta-dot">·</span>
          <span>最后更新 {topic.lastUpdated}</span>
        </div>
      </div>
      <div className="response-status">
        {topic.hasOfficialResponse ? (
          <span className="status-badge ok">已有官方回应</span>
        ) : (
          <span className="status-badge warn">暂无官方回应</span>
        )}
      </div>
    </div>
  )
}

function TimelineSection({ topic }: { topic: Topic }) {
  return (
    <div className="timeline-section">
      <h3 className="section-title">📅 事件时间线</h3>
      <div className="timeline-list">
        {topic.timeline.map((tl, idx) => (
          <div key={idx} className="timeline-item">
            <span className="timeline-time">{tl.time}</span>
            <span className="timeline-event">{tl.event}</span>
          </div>
        ))}
      </div>
      {topic.officialInfoGap && (
        <div className="info-gap-box">
          <strong>🔴 官方信息缺口：</strong>{topic.officialInfoGap}
        </div>
      )}
    </div>
  )
}

function InvolvedParties({ topic }: { topic: Topic }) {
  return (
    <div className="involved-section">
      <h3 className="section-title">👥 涉事主体</h3>
      <div className="party-list">
        {topic.involvedParties.map((p, idx) => (
          <span key={idx} className="party-tag">{p}</span>
        ))}
      </div>
    </div>
  )
}

export default function CompareWindow() {
  const { selectedTopic, setSelectedTopicId } = useStore()

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.onTopicSelected((topicId) => {
        setSelectedTopicId(topicId)
      })
    }
  }, [setSelectedTopicId])

  const categories: SourceCategory[] = ['authoritative', 'media', 'doubt', 'rumor']

  return (
    <div className="window compare-window">
      <header className="window-header">
        <h1>对比阅读</h1>
        <div className="header-actions">
          <span className="subtitle">多源交叉验证，避免信息偏差</span>
        </div>
      </header>

      {!selectedTopic ? (
        <div className="empty-state">
          <div className="empty-icon">📖</div>
          <h3>请从监测列表选择话题</h3>
          <p>在左侧「监测列表」窗口双击任意话题，即可在此查看权威发布、媒体报道、网民质疑和谣言澄清的对比呈现。</p>
        </div>
      ) : (
        <div className="compare-body">
          <TopicHeader topic={selectedTopic} />

          <div className="topic-summary-box">
            <strong>概要：</strong>{selectedTopic.summary}
          </div>

          <div className="topic-side-info">
            <TimelineSection topic={selectedTopic} />
            <InvolvedParties topic={selectedTopic} />
          </div>

          <div className="source-columns">
            {categories.map((cat) => (
              <SourceColumn
                key={cat}
                category={cat}
                sources={selectedTopic.sources.filter((s) => s.category === cat)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
