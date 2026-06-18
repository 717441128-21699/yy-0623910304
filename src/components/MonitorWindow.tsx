import { useState } from 'react'
import { useStore, matchTopicToGroup, evaluateGroupAlerts } from '../store'
import type { Topic, ObservationGroup, DispositionStatus } from '../types'
import type { AgendaLevel, GroupAlertTrigger } from '../types'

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

const agendaConfig: Record<AgendaLevel, {
  label: string
  bg: string
  border: string
  text: string
  icon: string
  shortLabel: string
}> = {
  urgent: {
    label: '一级预警',
    shortLabel: '一级',
    bg: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
    border: '#dc2626',
    text: '#dc2626',
    icon: '🚨',
  },
  alert: {
    label: '二级预警',
    shortLabel: '二级',
    bg: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
    border: '#d97706',
    text: '#b45309',
    icon: '⚠️',
  },
  watch: {
    label: '观察关注',
    shortLabel: '观察',
    bg: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
    border: '#2563eb',
    text: '#1d4ed8',
    icon: '👁',
  },
  routine: {
    label: '常规监测',
    shortLabel: '常规',
    bg: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
    border: '#059669',
    text: '#047857',
    icon: '✅',
  },
}

const gapSeverity = {
  critical: { label: '严重缺口', bg: '#fef2f2', border: '#fecaca', text: '#b91c1c' },
  moderate: { label: '中度缺口', bg: '#fffbeb', border: '#fde68a', text: '#b45309' },
  minor: { label: '轻微缺口', bg: '#f8fafc', border: '#e2e8f0', text: '#475569' },
  none: { label: '信息完整', bg: '#f0fdf4', border: '#bbf7d0', text: '#047857' },
}

const dispositionConfig: Record<DispositionStatus, { label: string; color: string; bg: string; icon: string }> = {
  pending_verify: { label: '待核实', color: '#b45309', bg: '#fffbeb', icon: '🔍' },
  contacted_official: { label: '已联系官方', color: '#1d4ed8', bg: '#eff6ff', icon: '📞' },
  ready_to_follow: { label: '可跟进', color: '#047857', bg: '#dcfce7', icon: '✅' },
  postponed: { label: '暂缓发稿', color: '#dc2626', bg: '#fee2e2', icon: '⏸' },
}

const dispositionOrder: DispositionStatus[] = ['pending_verify', 'contacted_official', 'ready_to_follow', 'postponed']

const presetSmartGroups = [
  { region: '京津冀', department: '', policyCategory: '经济政策', suggested: ['京津冀政策观察', '京津冀政务动态'] },
  { region: '', department: '教育部', policyCategory: '教育改革', suggested: ['教育改革动态', '教育部政策舆情'] },
  { region: '', department: '卫健委', policyCategory: '公共卫生', suggested: ['公共卫生舆情', '卫健委动态监测'] },
  { region: '长三角', department: '', policyCategory: '产业政策', suggested: ['长三角产业升级', '长三角政策观察'] },
  { region: '粤港澳大湾区', department: '', policyCategory: '', suggested: ['大湾区舆情'] },
]

function DispositionBadge({ status, onChange }: { status?: DispositionStatus; onChange?: (s: DispositionStatus | undefined) => void }) {
  if (!status) {
    return (
      <select
        className="disposition-select empty"
        value=""
        onChange={(e) => onChange && onChange(e.target.value as DispositionStatus)}
      >
        <option value="">未分配</option>
        {dispositionOrder.map((k) => (
          <option key={k} value={k}>{dispositionConfig[k].icon} {dispositionConfig[k].label}</option>
        ))}
      </select>
    )
  }
  const cfg = dispositionConfig[status]
  return (
    <select
      className="disposition-select"
      style={{ background: cfg.bg, color: cfg.color, borderColor: cfg.color }}
      value={status}
      onChange={(e) => onChange && onChange((e.target.value || undefined) as DispositionStatus | undefined)}
      title="点击切换处置阶段"
    >
      <option value="">清除</option>
      {dispositionOrder.map((k) => (
        <option key={k} value={k}>{dispositionConfig[k].icon} {dispositionConfig[k].label}</option>
      ))}
    </select>
  )
}

function TopicRow({
  topic,
  onDoubleClick,
  onDispositionChange,
}: {
  topic: Topic
  onDoubleClick: () => void
  onDispositionChange: (s: DispositionStatus | undefined) => void
}) {
  const { assessAgenda } = useStore()
  const sens = sensitivityColors[topic.sensitivity]
  const agenda = assessAgenda(topic)
  const agendaCfg = agendaConfig[agenda.level]
  const gapCfg = gapSeverity[topic.officialInfoGapSeverity]
  const gapText =
    topic.officialInfoGap.length > 42
      ? topic.officialInfoGap.slice(0, 42) + '…'
      : topic.officialInfoGap

  const rowHighlight =
    agenda.level === 'urgent'
      ? { background: 'rgba(220,38,38,0.04)', borderLeft: '3px solid #dc2626' }
      : agenda.level === 'alert'
        ? { background: 'rgba(217,119,6,0.03)', borderLeft: '3px solid #f59e0b' }
        : {}

  return (
    <tr
      className="topic-row"
      onDoubleClick={onDoubleClick}
      title="双击进入对比阅读"
      style={rowHighlight}
    >
      <td style={{ width: 80, textAlign: 'center' }}>
        <div
          className="agenda-badge"
          style={{ background: agendaCfg.bg, borderColor: agendaCfg.border, color: agendaCfg.text }}
        >
          <span className="agenda-icon">{agendaCfg.icon}</span>
          <div>
            <div className="agenda-label">{agendaCfg.shortLabel}</div>
            <div className="agenda-score">{agenda.score}分</div>
          </div>
        </div>
      </td>
      <td style={{ width: 60, textAlign: 'center' }}>
        <span className="tag" style={{ background: sens.bg, color: sens.text }}>{sens.label}</span>
      </td>
      <td style={{ width: 36, textAlign: 'center', color: trendColors[topic.trend], fontWeight: 700 }}>
        {trendIcons[topic.trend]}
      </td>
      <td className="topic-title-cell">
        <div className="topic-title-main">
          {topic.title}
          {agenda.level === 'urgent' && <span className="hot-tag">HOT</span>}
        </div>
        <div className="topic-summary">{topic.summary}</div>
        {topic.officialInfoGap && (
          <div
            className="gap-inline"
            style={{ background: gapCfg.bg, borderColor: gapCfg.border, color: gapCfg.text }}
            title={topic.officialInfoGap}
          >
            <span className="gap-inline-label">{gapCfg.label}：</span>
            {gapText}
          </div>
        )}
      </td>
      <td style={{ width: 76, textAlign: 'center' }}>
        <span className="num-badge reports">{topic.newReports}</span>
      </td>
      <td style={{ width: 76, textAlign: 'center' }}>
        <span className="num-badge selfmedia">{topic.selfMediaFollowUps}</span>
      </td>
      <td style={{ width: 180 }}>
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
      <td style={{ width: 56, textAlign: 'center', fontSize: 12 }}>
        {topic.hasOfficialResponse ? (
          <span className="response-tag yes">有回应</span>
        ) : (
          <span className="response-tag no">无回应</span>
        )}
      </td>
      <td style={{ width: 120, textAlign: 'center' }}>
        <DispositionBadge status={topic.dispositionStatus} onChange={onDispositionChange} />
      </td>
    </tr>
  )
}

export default function MonitorWindow() {
  const {
    topics,
    allTopics,
    groups,
    groupFilter,
    setGroupFilter,
    setSelectedTopicId,
    addGroup,
    updateGroupThreshold,
    setDisposition,
    assessAgenda,
    evaluateGroupAlerts,
  } = useStore()
  const [showAddGroup, setShowAddGroup] = useState(false)
  const [editingThresholdGroupId, setEditingThresholdGroupId] = useState<string | null>(null)
  const [thresholdForm, setThresholdForm] = useState<ObservationGroup['alertThreshold']>({})
  const [newGroup, setNewGroup] = useState<Partial<ObservationGroup> & {
    matchRegion?: string
    matchDept?: string
    matchPolicy?: string
    matchKeyword?: string
  }>({})

  const handleOpenTopic = (topicId: string) => {
    setSelectedTopicId(topicId)
    if (window.electronAPI) {
      window.electronAPI.openTopic(topicId)
    }
  }

  const handleAddGroup = () => {
    if (!newGroup.name) return
    const matchRule: ObservationGroup['matchRule'] = {}
    if (newGroup.matchRegion) matchRule.region = newGroup.matchRegion
    if (newGroup.matchDept) matchRule.department = newGroup.matchDept
    if (newGroup.matchPolicy) matchRule.policyCategory = newGroup.matchPolicy
    if (newGroup.matchKeyword) matchRule.keyword = newGroup.matchKeyword
    const hasAnyRule = Object.keys(matchRule).length > 0
    addGroup({
      id: 'g' + Date.now(),
      name: newGroup.name,
      isSmart: hasAnyRule,
      matchRule: hasAnyRule ? matchRule : undefined,
      alertThreshold: { agendaLevel: 'alert' },
    })
    setNewGroup({})
    setShowAddGroup(false)
  }

  const startEditThreshold = (g: ObservationGroup) => {
    setEditingThresholdGroupId(g.id)
    setThresholdForm(g.alertThreshold || {})
  }

  const saveThreshold = (gid: string) => {
    updateGroupThreshold(gid, thresholdForm)
    setEditingThresholdGroupId(null)
  }

  const activeGroup = groupFilter ? groups.find((g) => g.id === groupFilter) : null
  const urgentCount = topics.filter((t) => assessAgenda(t).level === 'urgent').length
  const alertCount = topics.filter((t) => assessAgenda(t).level === 'alert').length

  const highAlertTopics = allTopics.filter(
    (t) => assessAgenda(t).level === 'urgent' || assessAgenda(t).level === 'alert'
  )

  const dispositionCounts = dispositionOrder.reduce(
    (acc, k) => {
      acc[k] = highAlertTopics.filter((t) => t.dispositionStatus === k).length
      return acc
    },
    {} as Record<DispositionStatus, number>
  )

  const groupAlertMap: Record<string, GroupAlertTrigger[]> = {}
  for (const g of groups) {
    if (g.isSmart) {
      groupAlertMap[g.id] = evaluateGroupAlerts(g, allTopics)
    }
  }
  const totalGroupAlerts = Object.values(groupAlertMap).reduce((s, arr) => s + arr.length, 0)

  const activeGroupAlerts = activeGroup && groupAlertMap[activeGroup.id] ? groupAlertMap[activeGroup.id] : []

  return (
    <div className="window monitor-window">
      <header className="window-header">
        <div className="header-left">
          <h1>监测列表</h1>
          <div className="header-summary">
            {urgentCount > 0 && <span className="sum urgent">🚨 一级 {urgentCount}</span>}
            {alertCount > 0 && <span className="sum alert">⚠️ 二级 {alertCount}</span>}
            <span className="sum all">共 {topics.length} 个话题</span>
          </div>
        </div>
        <div className="header-actions">
          {totalGroupAlerts > 0 && (
            <span className="threshold-alert-tag" title="观察组阈值触发">
              🔔 {totalGroupAlerts} 条阈值预警
            </span>
          )}
          <span className="refresh-tag">实时同步中</span>
        </div>
      </header>

      <div className="monitor-body">
        <aside className="group-sidebar">
          <div className="sidebar-title">
            <span>观察组工作台</span>
            <button className="icon-btn" onClick={() => setShowAddGroup(true)} title="新建观察组">+</button>
          </div>

          {totalGroupAlerts > 0 && (
            <div className="group-alerts-banner">
              🔔 <strong>{totalGroupAlerts}</strong> 个话题触发观察组阈值
            </div>
          )}

          {showAddGroup && (
            <div className="add-group-form">
              <input
                type="text"
                placeholder="组名称 *"
                value={newGroup.name || ''}
                onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
              />
              <div className="form-label">智能匹配条件（不填则为手动分组）：</div>
              <input type="text" placeholder="地区（如 京津冀）"
                value={newGroup.matchRegion || ''}
                onChange={(e) => setNewGroup({ ...newGroup, matchRegion: e.target.value })}
              />
              <input type="text" placeholder="部门（如 教育部）"
                value={newGroup.matchDept || ''}
                onChange={(e) => setNewGroup({ ...newGroup, matchDept: e.target.value })}
              />
              <input type="text" placeholder="政策类别（如 教育改革）"
                value={newGroup.matchPolicy || ''}
                onChange={(e) => setNewGroup({ ...newGroup, matchPolicy: e.target.value })}
              />
              <input type="text" placeholder="关键词（可选）"
                value={newGroup.matchKeyword || ''}
                onChange={(e) => setNewGroup({ ...newGroup, matchKeyword: e.target.value })}
              />
              <div className="preset-tags">
                <div className="preset-title">快速建组：</div>
                {presetSmartGroups.slice(0, 3).map((p, i) => (
                  <button
                    key={i}
                    className="preset-btn"
                    onClick={() =>
                      setNewGroup({
                        name: p.suggested[0],
                        matchRegion: p.region,
                        matchDept: p.department,
                        matchPolicy: p.policyCategory,
                      })
                    }
                  >
                    {p.suggested[0]}
                  </button>
                ))}
              </div>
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
              <span className="group-name">📋 全部话题</span>
              <span className="group-count">{allTopics.length}</span>
            </li>
            {groups.map((g) => {
              const matchingTopics = g.isSmart
                ? allTopics.filter((t) => matchTopicToGroup(t, g)).length
                : 0
              const alerts = groupAlertMap[g.id] || []
              return (
                <li
                  key={g.id}
                  className={`group-item ${groupFilter === g.id ? 'active' : ''} ${alerts.length > 0 ? 'has-alert' : ''}`}
                  onClick={() => setGroupFilter(g.id)}
                  title={g.isSmart ? '智能分组：按条件自动匹配话题' : '手动分组'}
                >
                  <div className="group-row">
                    <span className="group-name">
                      {alerts.length > 0 && <span className="alert-badge">{alerts.length}</span>}
                      {g.isSmart && <span className="smart-dot">⚡</span>}
                      {g.name}
                    </span>
                    <button
                      className="threshold-edit-btn"
                      onClick={(e) => {
                        e.stopPropagation()
                        startEditThreshold(g)
                      }}
                      title="设置阈值"
                    >
                      🔔
                    </button>
                  </div>
                  <div className="group-row-sub">
                    <span className="group-meta">
                      {g.matchRule?.region && `·${g.matchRule.region}`}
                      {g.matchRule?.department && `·${g.matchRule.department}`}
                      {g.matchRule?.policyCategory && `·${g.matchRule.policyCategory}`}
                    </span>
                    {g.isSmart && matchingTopics > 0 && (
                      <span className="group-count">{matchingTopics}</span>
                    )}
                  </div>
                  {editingThresholdGroupId === g.id && (
                    <div className="threshold-edit-form" onClick={(e) => e.stopPropagation()}>
                      <div className="form-label">关注阈值（满足任一即提示）：</div>
                      <label>
                        <input
                          type="number"
                          placeholder="新增报道数"
                          value={thresholdForm?.newReports ?? ''}
                          onChange={(e) =>
                            setThresholdForm({
                              ...thresholdForm,
                              newReports: e.target.value ? Number(e.target.value) : undefined,
                            })
                          }
                        />
                        <span>新增报道 ≥</span>
                      </label>
                      <label>
                        <input
                          type="number"
                          placeholder="自媒体跟进数"
                          value={thresholdForm?.selfMediaFollowUps ?? ''}
                          onChange={(e) =>
                            setThresholdForm({
                              ...thresholdForm,
                              selfMediaFollowUps: e.target.value ? Number(e.target.value) : undefined,
                            })
                          }
                        />
                        <span>自媒体 ≥</span>
                      </label>
                      <label>
                        <select
                          value={thresholdForm?.agendaLevel || ''}
                          onChange={(e) =>
                            setThresholdForm({
                              ...thresholdForm,
                              agendaLevel: (e.target.value || undefined) as 'urgent' | 'alert' | undefined,
                            })
                          }
                        >
                          <option value="">议程等级不限制</option>
                          <option value="alert">≥ 二级预警</option>
                          <option value="urgent">≥ 一级预警</option>
                        </select>
                      </label>
                      <div className="form-actions">
                        <button className="btn btn-primary" onClick={() => saveThreshold(g.id)}>保存</button>
                        <button className="btn" onClick={() => setEditingThresholdGroupId(null)}>取消</button>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </aside>

        <div className="topic-list-container">
          {activeGroup && (
            <div className="filter-info">
              <div>
                当前筛选：<strong>{activeGroup.name}</strong>
                {activeGroup.isSmart && (
                  <span className="smart-tag">
                    ⚡ 智能匹配
                    {activeGroup.matchRule?.region && ` · 地区:${activeGroup.matchRule.region}`}
                    {activeGroup.matchRule?.department && ` · 部门:${activeGroup.matchRule.department}`}
                    {activeGroup.matchRule?.policyCategory && ` · 类别:${activeGroup.matchRule.policyCategory}`}
                    {activeGroup.matchRule?.keyword && ` · 关键词:${activeGroup.matchRule.keyword}`}
                    {activeGroup.alertThreshold && (
                      ` · 阈值: ${activeGroup.alertThreshold.newReports !== undefined ? `报道≥${activeGroup.alertThreshold.newReports} ` : ''}${activeGroup.alertThreshold.selfMediaFollowUps !== undefined ? `自媒体≥${activeGroup.alertThreshold.selfMediaFollowUps} ` : ''}${activeGroup.alertThreshold.agendaLevel ? `≥${activeGroup.alertThreshold.agendaLevel === 'urgent' ? '一级' : '二级'}` : ''}`
                    )}
                  </span>
                )}
              </div>
              <button className="link-btn" onClick={() => setGroupFilter(null)}>清除筛选</button>
            </div>
          )}

          {activeGroupAlerts.length > 0 && (
            <div className="threshold-trigger-box">
              <div className="threshold-trigger-title">🔔 当前观察组阈值触发（{activeGroupAlerts.length}）：</div>
              <ul className="trigger-list">
                {activeGroupAlerts.map((tr, i) => (
                  <li key={i}>
                    <strong>{tr.topicTitle}</strong>
                    <span className="trigger-reasons">
                      {tr.reasons.map((r, ri) => (
                        <span key={ri} className="trigger-reason">{r}</span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="disposition-dashboard">
            <div className="disp-title">🎯 选题处置台（一级/二级预警共 {highAlertTopics.length} 个）</div>
            <div className="disp-bar">
              {dispositionOrder.map((k) => {
                const cfg = dispositionConfig[k]
                return (
                  <div key={k} className="disp-cell" style={{ borderColor: cfg.color, background: cfg.bg }}>
                    <div className="disp-cell-num" style={{ color: cfg.color }}>
                      {cfg.icon} {dispositionCounts[k]}
                    </div>
                    <div className="disp-cell-label" style={{ color: cfg.color }}>{cfg.label}</div>
                  </div>
                )
              })}
              <div className="disp-cell unassigned">
                <div className="disp-cell-num">
                  ○ {highAlertTopics.filter((t) => !t.dispositionStatus).length}
                </div>
                <div className="disp-cell-label">未分配</div>
              </div>
            </div>
          </div>

          <div className="agenda-legend">
            <div className="legend-title">议程预警等级说明：</div>
            {(Object.keys(agendaConfig) as AgendaLevel[]).map((lv) => {
              const cfg = agendaConfig[lv]
              return (
                <div
                  key={lv}
                  className="legend-item"
                  style={{ background: cfg.bg, borderColor: cfg.border, color: cfg.text }}
                >
                  <span>{cfg.icon} {cfg.label}</span>
                  <small>
                    {lv === 'urgent' && '综合评分≥75：正在形成议程'}
                    {lv === 'alert' && '综合评分≥55：有形成议程潜力'}
                    {lv === 'watch' && '综合评分≥35：持续观察'}
                    {lv === 'routine' && '综合评分<35：常规监测'}
                  </small>
                </div>
              )
            })}
          </div>

          {urgentCount > 0 && (
            <div className="gap-warning urgent-warn">
              <strong>🚨 紧急提醒：</strong>
              当前有 {urgentCount} 个一级预警话题，正在快速形成公共议程，建议优先核实处理。
            </div>
          )}

          <table className="topic-table agenda-table">
            <thead>
              <tr>
                <th style={{ width: 80 }}>预警等级</th>
                <th style={{ width: 60 }}>敏感度</th>
                <th style={{ width: 36 }}>趋势</th>
                <th>话题 / 官方信息缺口</th>
                <th style={{ width: 76 }}>新增报道</th>
                <th style={{ width: 76 }}>自媒体跟进</th>
                <th style={{ width: 180 }}>评论焦点</th>
                <th style={{ width: 56 }}>官方回应</th>
                <th style={{ width: 120 }}>处置阶段</th>
              </tr>
            </thead>
            <tbody>
              {topics.length === 0 ? (
                <tr>
                  <td colSpan={9} className="empty-tip">
                    {activeGroup?.isSmart
                      ? '当前智能匹配条件下暂无话题，请尝试调整匹配规则。'
                      : '该观察组暂无话题'}
                  </td>
                </tr>
              ) : (
                [...topics]
                  .sort((a, b) => assessAgenda(b).score - assessAgenda(a).score)
                  .map((t) => (
                    <TopicRow
                      key={t.id}
                      topic={t}
                      onDoubleClick={() => handleOpenTopic(t.id)}
                      onDispositionChange={(s) => setDisposition(t.id, s)}
                    />
                  ))
              )}
            </tbody>
          </table>

          <div className="tip-footnote">
            💡 双击话题行可在「对比阅读」窗口查看多来源信息，「编辑提示」窗口同步显示核实要点；
            预警等级综合报道量、自媒体热度、评论量、敏感度、官方回应情况和信息缺口计算；
            处置阶段可在本行或「编辑提示」窗口修改。
          </div>
        </div>
      </div>
    </div>
  )
}
