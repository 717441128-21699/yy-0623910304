export type DispositionStatus =
  | 'pending_verify'
  | 'contacted_official'
  | 'ready_to_follow'
  | 'postponed'

export interface ObservationGroup {
  id: string
  name: string
  isSmart: boolean
  matchRule?: {
    region?: string
    department?: string
    policyCategory?: string
    keyword?: string
  }
  alertThreshold?: {
    newReports?: number
    selfMediaFollowUps?: number
    agendaLevel?: 'urgent' | 'alert'
  }
}

export type SourceCategory = 'authoritative' | 'media' | 'doubt' | 'rumor'
export type SourceMark = 'none' | 'read' | 'starred'

export interface SourceItem {
  id: string
  category: SourceCategory
  title: string
  source: string
  time: string
  content: string
  url?: string
  mark?: SourceMark
  note?: string
}

export interface CommentFocus {
  keyword: string
  count: number
  sentiment: 'positive' | 'negative' | 'neutral'
}

export interface VerificationPoint {
  id: string
  label: string
  description: string
  status: 'pending' | 'verified' | 'warning'
}

export type AgendaLevel = 'urgent' | 'alert' | 'watch' | 'routine'

export interface AgendaAssessment {
  level: AgendaLevel
  score: number
  label: string
  suggestion: string
  factors: { label: string; value: number; weight: number }[]
}

export interface GroupAlertTrigger {
  groupId: string
  topicId: string
  topicTitle: string
  reasons: string[]
}

export interface Topic {
  id: string
  title: string
  summary: string
  region?: string
  department?: string
  policyCategory?: string
  newReports: number
  selfMediaFollowUps: number
  commentFocuses: CommentFocus[]
  officialInfoGap: string
  officialInfoGapSeverity: 'critical' | 'moderate' | 'minor' | 'none'
  sensitivity: 'high' | 'medium' | 'low'
  trend: 'rising' | 'stable' | 'declining'
  sources: SourceItem[]
  verificationPoints: VerificationPoint[]
  timeline: { time: string; event: string }[]
  involvedParties: string[]
  hasOfficialResponse: boolean
  lastUpdated: string
  dispositionStatus?: DispositionStatus
}

declare global {
  interface Window {
    electronAPI?: {
      openTopic: (topicId: string) => void
      onTopicSelected: (callback: (topicId: string) => void) => void
      broadcastStateChange: (payload: {
        topics: Topic[]
        groups: ObservationGroup[]
        selectedTopicId: string | null
      }) => void
      onStateChanged: (
        callback: (payload: {
          topics: Topic[]
          groups: ObservationGroup[]
          selectedTopicId: string | null
        }) => void
      ) => void
    }
  }
}
