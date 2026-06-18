export interface ObservationGroup {
  id: string
  name: string
  region?: string
  department?: string
  policyCategory?: string
}

export type SourceCategory = 'authoritative' | 'media' | 'doubt' | 'rumor'

export interface SourceItem {
  id: string
  category: SourceCategory
  title: string
  source: string
  time: string
  content: string
  url?: string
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

export interface Topic {
  id: string
  groupId: string
  title: string
  summary: string
  newReports: number
  selfMediaFollowUps: number
  commentFocuses: CommentFocus[]
  officialInfoGap: string
  sensitivity: 'high' | 'medium' | 'low'
  trend: 'rising' | 'stable' | 'declining'
  sources: SourceItem[]
  verificationPoints: VerificationPoint[]
  timeline: { time: string; event: string }[]
  involvedParties: string[]
  hasOfficialResponse: boolean
  lastUpdated: string
}

declare global {
  interface Window {
    electronAPI?: {
      openTopic: (topicId: string) => void
      onTopicSelected: (callback: (topicId: string) => void) => void
    }
  }
}
