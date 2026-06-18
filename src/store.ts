import { useState, useEffect, useCallback } from 'react'
import { mockTopics, mockGroups } from './mockData'
import type { Topic, ObservationGroup } from './types'

let listeners: Array<() => void> = []
let currentSelectedTopicId: string | null = null
let currentGroupFilter: string | null = null
let topicsData: Topic[] = [...mockTopics]
let groupsData: ObservationGroup[] = [...mockGroups]

function notify() {
  listeners.forEach((l) => l())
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

  const filteredTopics = currentGroupFilter
    ? topicsData.filter((t) => t.groupId === currentGroupFilter)
    : topicsData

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
    addGroup,
  }
}
