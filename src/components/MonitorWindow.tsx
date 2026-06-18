import { useState } from 'react'
import { useStore } from '../store'
import type { Topic, ObservationGroup } from '../types'

const sensitivityColors = {
  high: { bg: '#fee2e2', text: '#dc2626', label: '高敏' },
  medium: { bg: '#fef3c7', text: '#d97706', label: '中敏' },
  low: { bg: '#d1fae5', text: '#059669', label: '低敏' },
}

const trendIcons = {
  rising: '↑',
  stable: '→',
  declining: '↓',
}

const trendColors = {
  rising: '#dc2626',
  stable: '#6b7280',
  declining: '#059669',
}

function TopicRow({ topic, onDoubleClick }: { topic: Topic; onDoubleClick: () => void }) {
  const sens = sensitivityColors[topic.sensitivity]
  return (
    <tr
      className="topic-row"
      onDoubleClick={onDoubleClick}
      title="双击进入对比阅读"
    >
      <td style={{ width: 60, textAlign: 'center' }}>
        <span
          className="tag"
          style={{ background: sens.bg, color: sens.text }}
        >
          {sens.label}
        </span>
      </td>
      <td style={{ width: 40, textAlign: 'center', color: trendColors[topic.trend], fontWeight: 700 }}>
        {trendIcons[topic.trend]}
      </td>
      <td className="topic-title">
        <div className="topic-title-main">{topic.title}</div>
        <div className="topic-summary">{topic.summary}</div>
      </td>
      <td style={{ width: 80, textAlign: 'center' }}>
        <span className="num-badge reports">{topic.newReports}</span>
      </td>
      <td style={{ width: 80, textAlign: 'center' }}>
        <span className="num-badge selfmedia">{topic.selfMediaFollowUps}</span>
      </td>
      <td style={{ width: 200 }}>
        <div className="comment-focus">
          {topic.commentFocuses.slice(0, 2).map((cf) => (
            <span
              key={cf.keyword}
              className={`comment-tag sentiment-${cf.sentiment}`}
              title={`讨论量: ${cf.count}`}
            >
              {cf.keyword}
            </span>
          ))}
        </div>
      </td>
      <td style={{ width: 90, textAlign: 'center', color: '#6b7280', fontSize: 12 }}>
        {topic.lastUpdated.split(' ')[1]}
      </td>
    </tr>
  )
}

export default function MonitorWindow() {
  const { topics, groups, groupFilter, setGroupFilter, setSelectedTopicId, addGroup } = useStore()
  const [showAddGroup, setShowAddGroup] = useState(false)
  const [newGroup, setNewGroup] = useState<Partial<ObservationGroup>>({})

  const handleOpenTopic = (topicId: string) => {
    setSelectedTopicId(topicId)
    if (window.electronAPI) {
      window.electronAPI.openTopic(topicId)
    }
  }

  const handleAddGroup = () => {
    if (!newGroup.name) return
    addGroup({
      id: 'g' + Date.now(),
      name: newGroup.name,
      region: newGroup.region,
      department: newGroup.department,
      policyCategory: newGroup.policyCategory,
    })
    setNewGroup({})
    setShowAddGroup(false)
  }

  return (
    <div className="window monitor-window">
      <header className="window-header">
        <h1>监测列表</h1>
        <div className="header-actions">
          <span className="topic-count">共 {topics.length} 个话题</span>
        </div>
      </header>

      <div className="monitor-body">
        <aside className="group-sidebar">
          <div className="sidebar-title">
            <span>观察组</span>
            <button className="icon-btn" onClick={() => setShowAddGroup(true)} title="新建观察组">+</button>
          </div>

          {showAddGroup && (
            <div className="add-group-form">
              <input
                type="text"
                placeholder="组名称"
                value={newGroup.name || ''}
                onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
              />
              <input
                type="text"
                placeholder="地区（可选）"
                value={newGroup.region || ''}
                onChange={(e) => setNewGroup({ ...newGroup, region: e.target.value })}
              />
              <input
                type="text"
                placeholder="部门（可选）"
                value={newGroup.department || ''}
                onChange={(e) => setNewGroup({ ...newGroup, department: e.target.value })}
              />
              <input
                type="text"
                placeholder="政策类别（可选）"
                value={newGroup.policyCategory || ''}
                onChange={(e) => setNewGroup({ ...newGroup, policyCategory: e.target.value })}
              />
              <div className="form-actions">
                <button className="btn btn-primary" onClick={handleAddGroup}>确认</button>
                <button className="btn" onClick={() => setShowAddGroup(false)}>取消</button>
              </div>
            </div>
          )}

          <ul className="group-list">
            <li
              className={groupFilter === null ? 'active' : ''}
              onClick={() => setGroupFilter(null)}
            >
              <span className="group-name">全部话题</span>
            </li>
            {groups.map((g) => (
              <li
                key={g.id}
                className={groupFilter === g.id ? 'active' : ''}
                onClick={() => setGroupFilter(g.id)}
              >
                <span className="group-name">{g.name}</span>
                <span className="group-meta">
                  {g.region && `·${g.region}`}
                  {g.department && `·${g.department}`}
                  {g.policyCategory && `·${g.policyCategory}`}
                </span>
              </li>
            ))}
          </ul>
        </aside>

        <div className="topic-list-container">
          {groupFilter && (
            <div className="filter-info">
              当前筛选：{groups.find((g) => g.id === groupFilter)?.name}
              <button className="link-btn" onClick={() => setGroupFilter(null)}>清除筛选</button>
            </div>
          )}

          {topics.some((t) => t.officialInfoGap) && (
            <div className="gap-warning">
              <strong>⚠ 官方信息缺口：</strong>
              {topics.filter((t) => t.officialInfoGap).length} 个话题存在官方信息缺失，建议优先核实。
            </div>
          )}

          <table className="topic-table">
            <thead>
              <tr>
                <th style={{ width: 60 }}>敏感度</th>
                <th style={{ width: 40 }}>趋势</th>
                <th>话题</th>
                <th style={{ width: 80 }}>新增报道</th>
                <th style={{ width: 80 }}>自媒体跟进</th>
                <th style={{ width: 200 }}>评论焦点</th>
                <th style={{ width: 90 }}>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {topics.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-tip">该观察组暂无话题</td>
                </tr>
              ) : (
                topics.map((t) => (
                  <TopicRow
                    key={t.id}
                    topic={t}
                    onDoubleClick={() => handleOpenTopic(t.id)}
                  />
                ))
              )}
            </tbody>
          </table>

          <div className="tip-footnote">
            💡 双击话题行可在「对比阅读」窗口查看多来源信息，「编辑提示」窗口同步显示核实要点
          </div>
        </div>
      </div>
    </div>
  )
}
