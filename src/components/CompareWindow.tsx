import { useEffect, useState } from 'react'
import { useStore } from '../store'
import type { SourceCategory, SourceItem, Topic, SourceMark, AgendaLevel } from '../types'

const columnConfig: Record<SourceCategory, { title: string; color: string; bg: string; border: string }> = {
  authoritative: { title: '权威发布', color: '#1d4ed8', bg: '#eff6ff', border: '#93c5fd' },
  media: { title: '媒体报道', color: '#0369a1', bg: '#f0f9ff', border: '#7dd3fc' },
  doubt: { title: '网民质疑', color: '#b45309', bg: '#fffbeb', border: '#fcd34d' },
  rumor: { title: '谣言澄清', color: '#7c2d12', bg: '#fef2f2', border: '#fca5a5' },
}

const markStyles: Record<SourceMark, { label: string; icon: string }> = {
  none: { label: '未处理', icon: '○' },
  read: { label: '已读', icon: '✓' },
  starred: { label: '重点关注', icon: '★' },
}

const agendaLabels: Record<AgendaLevel, { label: string; color: string; bg: string }> = {
  urgent: { label: '一级预警 · 正在形成公共议程', color: '#dc2626', bg: 'linear-gradient(90deg,#fee2e2,#fef2f2)' },
  alert: { label: '二级预警 · 具有形成议程潜力', color: '#d97706', bg: 'linear-gradient(90deg,#fef3c7,#fffbeb)' },
  watch: { label: '观察关注 · 持续监测走势', color: '#2563eb', bg: 'linear-gradient(90deg,#dbeafe,#eff6ff)' },
  routine: { label: '常规监测 · 按正常流程判断', color: '#059669', bg: 'linear-gradient(90deg,#d1fae5,#f0fdf4)' },
}

type SourceFilter = 'all' | 'unread' | 'starred' | 'read'

function SourceCard({
  item,
  topicId,
  onMark,
  onNote,
}: {
  item: SourceItem
  topicId: string
  onMark: (sourceId: string, mark: SourceMark) => void
  onNote: (sourceId: string, note: string) => void
}) {
  const mark = item.mark || 'none'
  const isStarred = mark === 'starred'
  const isRead = mark === 'read'

  return (
    <div
      className={`source-card ${isStarred ? 'card-starred' : ''} ${isRead ? 'card-read' : ''}`}
    >
      <div className="source-card-header">
        <span className="source-name">{item.source}</span>
        <span className="source-time">{item.time}</span>
      </div>
      <h4 className="source-title">{item.title}</h4>
      <p className="source-content">{item.content}</p>
      <div className="source-note-area">
        <textarea
          className="source-note-input"
          placeholder="✍️ 编辑核实摘记（如关键数据、需采访点、疑点等）..."
          value={item.note || ''}
          onChange={(e) => onNote(item.id, e.target.value)}
          rows={item.note ? 2 : 1}
        />
      </div>
      <div className="source-card-footer">
        <div className="mark-info">
          <span className={`mark-indicator mark-${mark}`}>
            {markStyles[mark].icon} {markStyles[mark].label}
          </span>
          {item.note && <span className="note-exist-badge">📝 已写摘记</span>}
        </div>
        <div className="mark-actions">
          <button
            className={`mark-btn ${isRead ? 'active-read' : ''}`}
            onClick={() => onMark(item.id, isRead ? 'none' : 'read')}
            title="标记已读"
          >
            {isRead ? '✓ 已读' : '✓ 标已读'}
          </button>
          <button
            className={`mark-btn star ${isStarred ? 'active-star' : ''}`}
            onClick={() => onMark(item.id, isStarred ? 'read' : 'starred')}
            title="标记重点关注"
          >
            {isStarred ? '★ 重点' : '☆ 重点'}
          </button>
        </div>
      </div>
    </div>
  )
}

function SourceColumn({
  category,
  sources,
  topicId,
  filter,
  onMark,
  onNote,
}: {
  category: SourceCategory
  sources: SourceItem[]
  topicId: string
  filter: SourceFilter
  onMark: (sourceId: string, mark: SourceMark) => void
  onNote: (sourceId: string, note: string) => void
}) {
  const config = columnConfig[category]
  const filtered =
    filter === 'all'
      ? sources
      : filter === 'unread'
        ? sources.filter((s) => !s.mark || s.mark === 'none')
        : sources.filter((s) => (s.mark || 'none') === filter)
  const starredCount = sources.filter((s) => s.mark === 'starred').length
  const unreadCount = sources.filter((s) => !s.mark || s.mark === 'none').length
  const noteCount = sources.filter((s) => s.note && s.note.trim().length > 0).length

  return (
    <div className="source-column">
      <div
        className="column-header"
        style={{ background: config.bg, borderColor: config.border, color: config.color }}
      >
        <div>
          <span className="column-title" style={{ color: config.color }}>
            {config.title}
          </span>
          <span className="column-count">{sources.length} 条</span>
        </div>
        <div className="column-mini-stats">
          {unreadCount > 0 && <span className="mini-count unread">{unreadCount}未读</span>}
          {starredCount > 0 && <span className="mini-count star">{starredCount}★</span>}
          {noteCount > 0 && <span className="mini-count note">{noteCount}📝</span>}
        </div>
      </div>
      <div className="column-body">
        {filtered.length === 0 ? (
          <div className="empty-column">
            {filter === 'all' ? '暂无该类信息' : '当前筛选下无内容'}
          </div>
        ) : (
          filtered
            .sort((a, b) => {
              const aW = a.mark === 'starred' ? 2 : a.mark === 'read' ? 0 : 1
              const bW = b.mark === 'starred' ? 2 : b.mark === 'read' ? 0 : 1
              return bW - aW
            })
            .map((s) => (
              <SourceCard key={s.id} item={s} topicId={topicId} onMark={onMark} onNote={onNote} />
            ))
        )}
      </div>
    </div>
  )
}

function TopicHeader({ topic, agenda }: { topic: Topic; agenda: { level: AgendaLevel; score: number; suggestion: string } }) {
  const sensLabels = { high: '高敏感', medium: '中敏感', low: '低敏感' }
  const trendLabels = { rising: '持续发酵', stable: '走势平稳', declining: '热度下降' }
  const sensColors = { high: '#dc2626', medium: '#d97706', low: '#059669' }
  const agCfg = agendaLabels[agenda.level]

  return (
    <div className="compare-topic-header">
      <div style={{ flex: 1 }}>
        <div className="agenda-strip" style={{ background: agCfg.bg, color: agCfg.color }}>
          <strong>{agCfg.label}</strong>
          <span className="agenda-strip-score">综合评分 {agenda.score}</span>
        </div>
        <h2 className="compare-topic-title">{topic.title}</h2>
        <div className="compare-topic-meta">
          <span style={{ color: sensColors[topic.sensitivity], fontWeight: 600 }}>
            {sensLabels[topic.sensitivity]}
          </span>
          <span className="meta-dot">·</span>
          <span>{trendLabels[topic.trend]}</span>
          <span className="meta-dot">·</span>
          <span>报道 {topic.newReports} / 自媒体 {topic.selfMediaFollowUps}</span>
          <span className="meta-dot">·</span>
          <span>更新 {topic.lastUpdated}</span>
        </div>
      </div>
      <div className="response-status">
        {topic.hasOfficialResponse ? (
          <span className="status-badge ok">已有官方回应</span>
        ) : (
          <span className="status-badge warn">⚠ 暂无官方回应</span>
        )}
      </div>
    </div>
  )
}

export default function CompareWindow() {
  const { selectedTopic, setSelectedTopicId, markSource, setSourceNote, assessAgenda } = useStore()
  const [filter, setFilter] = useState<SourceFilter>('all')

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.onTopicSelected((topicId) => {
        setSelectedTopicId(topicId)
        setFilter('all')
      })
    }
  }, [setSelectedTopicId])

  const categories: SourceCategory[] = ['authoritative', 'media', 'doubt', 'rumor']
  const agenda = selectedTopic ? assessAgenda(selectedTopic) : null

  const handleMark = (sourceId: string, mark: SourceMark) => {
    if (!selectedTopic) return
    markSource(selectedTopic.id, sourceId, mark)
  }

  const handleNote = (sourceId: string, note: string) => {
    if (!selectedTopic) return
    setSourceNote(selectedTopic.id, sourceId, note)
  }

  if (!selectedTopic || !agenda) {
    return (
      <div className="window compare-window">
        <header className="window-header">
          <h1>对比阅读</h1>
          <div className="header-actions">
            <span className="subtitle">多源交叉验证，避免信息偏差</span>
          </div>
        </header>
        <div className="empty-state">
          <div className="empty-icon">📖</div>
          <h3>请从监测列表选择话题</h3>
          <p>在「监测列表」窗口双击任意话题，即可在此查看权威发布、媒体报道、网民质疑和谣言澄清的对比呈现。</p>
          <div className="tips-intro">
            <h4>本窗口使用说明：</h4>
            <ul>
              <li>每条信息可标记 <strong>已读</strong> 或 <strong>重点关注</strong></li>
              <li>顶部状态栏可筛选显示范围（全部 / 未读 / 重点）</li>
              <li>重点关注的信息会在「编辑提示」中汇总参考</li>
            </ul>
          </div>
        </div>
      </div>
    )
  }

  const totalSources = selectedTopic.sources.length
  const totalStarred = selectedTopic.sources.filter((s) => s.mark === 'starred').length
  const totalRead = selectedTopic.sources.filter((s) => s.mark === 'read').length
  const totalUnread = totalSources - totalStarred - totalRead
  const totalNotes = selectedTopic.sources.filter((s) => s.note && s.note.trim().length > 0).length

  return (
    <div className="window compare-window">
      <header className="window-header">
        <h1>对比阅读</h1>
        <div className="header-actions compare-actions">
          <span className="subtitle">多源交叉验证 · 已标记 {totalStarred}★ / {totalRead}✓ / {totalUnread}未读 / {totalNotes}📝摘记</span>
          <div className="filter-tabs">
            {([
              { k: 'all', label: '全部', count: totalSources },
              { k: 'unread', label: '未读', count: totalUnread },
              { k: 'starred', label: '★ 重点', count: totalStarred },
            ] as { k: SourceFilter; label: string; count: number }[]).map((f) => (
              <button
                key={f.k}
                className={`filter-tab ${filter === f.k ? 'active' : ''}`}
                onClick={() => setFilter(f.k)}
              >
                {f.label}
                <span className="tab-count">{f.count}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="compare-body">
        <TopicHeader topic={selectedTopic} agenda={agenda} />

        <div className="agenda-suggestion">
          <strong>💡 选题建议：</strong>
          {agenda.suggestion}
        </div>

        <div className="topic-summary-box">
          <strong>概要：</strong>{selectedTopic.summary}
        </div>

        <div className="topic-side-info">
          <div className="timeline-section">
            <h3 className="section-title">📅 事件时间线</h3>
            <div className="timeline-list">
              {selectedTopic.timeline.map((tl, idx) => (
                <div key={idx} className="timeline-item">
                  <span className="timeline-time">{tl.time}</span>
                  <span className="timeline-event">{tl.event}</span>
                </div>
              ))}
            </div>
            {selectedTopic.officialInfoGap && (
              <div className={`info-gap-box gap-${selectedTopic.officialInfoGapSeverity}`}>
                <strong>🔴 官方信息缺口（{selectedTopic.officialInfoGapSeverity === 'critical' ? '严重' : selectedTopic.officialInfoGapSeverity === 'moderate' ? '中度' : '轻微'}）：</strong>
                {selectedTopic.officialInfoGap}
              </div>
            )}
          </div>
          <div>
            <div className="involved-section">
              <h3 className="section-title">👥 涉事主体</h3>
              <div className="party-list">
                {selectedTopic.involvedParties.map((p, idx) => (
                  <span key={idx} className="party-tag">{p}</span>
                ))}
              </div>
            </div>
            <div className="score-breakdown">
              <h3 className="section-title">📊 议程评分构成</h3>
              <div className="score-list">
                {agenda.factors.map((f, idx) => (
                  <div key={idx} className="score-item">
                    <span className="score-label">{f.label}</span>
                    <div className="score-bar-wrap">
                      <div
                        className="score-bar"
                        style={{ width: `${Math.min(100, f.value)}%` }}
                      />
                    </div>
                    <span className="score-num">{Math.round(f.value * f.weight)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="source-columns">
          {categories.map((cat) => (
            <SourceColumn
              key={cat}
              category={cat}
              sources={selectedTopic.sources.filter((s) => s.category === cat)}
              topicId={selectedTopic.id}
              filter={filter}
              onMark={handleMark}
              onNote={handleNote}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
