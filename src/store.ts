import { useState, useEffect, useCallback } from 'react'
import { mockTopics, mockGroups } from './mockData'
import type { Topic, ObservationGroup, AgendaAssessment, SourceMark } from './types'

let listeners: Array<() => void> = []
let currentSelectedTopicId: string | null = null
let currentGroupFilter: string | null = null
let topicsData: Topic[] = [...mockTopics]
let groupsData: ObservationGroup[] = [...mockGroups]

function notify() {
  listeners.forEach((l) => l())
}

export function matchTopicToGroup(topic: Topic, group: ObservationGroup): boolean {
  if (!group.isSmart || !group.matchRule) return false
  const rule = group.matchRule
  if (rule.region && topic.region !== rule.region && topic.region !== '全国') {
    return false
  }
  if (rule.department) {
    const topicDept = topic.department || ''
    if (topicDept !== rule.department && !topicDept.includes(rule.department)) {
      return false
    }
  }
  if (rule.policyCategory && topic.policyCategory !== rule.policyCategory) {
    return false
  }
  if (rule.keyword) {
    const kw = rule.keyword.toLowerCase()
    if (
      !topic.title.toLowerCase().includes(kw) &&
      !topic.summary.toLowerCase().includes(kw)
    ) {
      return false
    }
  }
  return true
}

export function assessAgenda(topic: Topic): AgendaAssessment {
  const factors: AgendaAssessment['factors'] = []

  const reportsScore = Math.min(100, (topic.newReports / 50) * 100)
  factors.push({ label: '新增报道量', value: reportsScore, weight: 0.2 })

  const selfMediaScore = Math.min(100, (topic.selfMediaFollowUps / 500) * 100)
  factors.push({ label: '自媒体跟进数', value: selfMediaScore, weight: 0.25 })

  const totalComments = topic.commentFocuses.reduce((sum, c) => sum + c.count, 0)
  const commentScore = Math.min(100, (totalComments / 5000) * 100)
  factors.push({ label: '评论讨论热度', value: commentScore, weight: 0.2 })

  const sensitivityScore =
    topic.sensitivity === 'high' ? 100 : topic.sensitivity === 'medium' ? 60 : 30
  factors.push({ label: '涉政敏感度', value: sensitivityScore, weight: 0.15 })

  const responseScore = topic.hasOfficialResponse ? 0 : 100
  factors.push({ label: '官方回应缺失', value: responseScore, weight: 0.1 })

  const gapScoreMap = { critical: 100, moderate: 60, minor: 30, none: 0 }
  const gapScore = gapScoreMap[topic.officialInfoGapSeverity] || 0
  factors.push({ label: '官方信息缺口', value: gapScore, weight: 0.1 })

  const trendBonus = topic.trend === 'rising' ? 1.2 : topic.trend === 'declining' ? 0.8 : 1.0
  const baseScore = factors.reduce((sum, f) => sum + f.value * f.weight, 0)
  const score = Math.min(100, Math.round(baseScore * trendBonus))

  let level: AgendaAssessment['level']
  let label: string
  let suggestion: string

  if (score >= 75) {
    level = 'urgent'
    label = '一级预警'
    suggestion = '议题正在快速形成公共议程，涉政敏感且官方信息缺口大，建议立即组织跟进，先核实关键信息，必要时暂缓发稿并上报'
  } else if (score >= 55) {
    level = 'alert'
    label = '二级预警'
    suggestion = '议题具有形成公共议程的潜力，建议补充核实后确定报道力度，重点关注权威回应和网民质疑的差异'
  } else if (score >= 35) {
    level = 'watch'
    label = '观察关注'
    suggestion = '议题目前热度可控，建议持续监测走势，如出现关键信息更新或热度突变再考虑跟进'
  } else {
    level = 'routine'
    label = '常规监测'
    suggestion = '议题热度较低、信息较完整，可按常规选题流程判断是否跟进'
  }

  return { level, score, label, suggestion, factors }
}

export function setSelectedTopicId(id: string | null) {
  currentSelectedTopicId = id
  notify()
}

export function setGroupFilter(groupId: string | null) {
  currentGroupFilter = groupId
  notify()
}

export function getSelectedTopic(): Topic | null {
  if (!currentSelectedTopicId) return null
  return topicsData.find((t) => t.id === currentSelectedTopicId) || null
}

export function useStore() {
  const [, setTick] = useState(0)

  useEffect(() => {
    const listener = () => setTick((t) => t + 1)
    listeners.push(listener)
    return () => {
      listeners = listeners.filter((l) => l !== listener)
    }
  }, [])

  const filteredTopics = (() => {
    if (!currentGroupFilter) return topicsData
    const group = groupsData.find((g) => g.id === currentGroupFilter)
    if (!group) return []
    if (group.isSmart) {
      return topicsData.filter((t) => matchTopicToGroup(t, group))
    }
    return []
  })()

  const updateVerificationPoint = useCallback(
    (topicId: string, pointId: string, status: 'pending' | 'verified' | 'warning') => {
      topicsData = topicsData.map((t) => {
        if (t.id !== topicId) return t
        return {
          ...t,
          verificationPoints: t.verificationPoints.map((p) =>
            p.id === pointId ? { ...p, status } : p
          ),
        }
      })
      notify()
    },
    []
  )

  const markSource = useCallback((topicId: string, sourceId: string, mark: SourceMark) => {
    topicsData = topicsData.map((t) => {
      if (t.id !== topicId) return t
      return {
        ...t,
        sources: t.sources.map((s) =>
          s.id === sourceId ? { ...s, mark } : s
        ),
      }
    })
    notify()
  }, [])

  const addGroup = useCallback((group: ObservationGroup) => {
    groupsData = [...groupsData, group]
    notify()
  }, [])

  return {
    topics: filteredTopics,
    allTopics: topicsData,
    groups: groupsData,
    selectedTopicId: currentSelectedTopicId,
    selectedTopic: getSelectedTopic(),
    groupFilter: currentGroupFilter,
    setSelectedTopicId,
    setGroupFilter,
    updateVerificationPoint,
    markSource,
    addGroup,
    assessAgenda,
  }
}
