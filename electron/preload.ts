import { contextBridge, ipcRenderer } from 'electron'
import type { Topic, ObservationGroup } from '../src/types'

type StatePayload = {
  topics: Topic[]
  groups: ObservationGroup[]
  selectedTopicId: string | null
}

contextBridge.exposeInMainWorld('electronAPI', {
  openTopic: (topicId: string) => ipcRenderer.send('open-topic', topicId),
  onTopicSelected: (callback: (topicId: string) => void) => {
    ipcRenderer.on('topic-selected', (_event, topicId) => callback(topicId)
  },
  broadcastStateChange: (payload: StatePayload) =>
    ipcRenderer.send('store-state-changed', payload),
  onStateChanged: (callback: (payload: StatePayload) => void) => {
    ipcRenderer.on('store-state-broadcast', (_event, payload) => callback(payload as StatePayload))
  },
})
