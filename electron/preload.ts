import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  openTopic: (topicId: string) => ipcRenderer.send('open-topic', topicId),
  onTopicSelected: (callback: (topicId: string) => void) => {
    ipcRenderer.on('topic-selected', (_event, topicId) => callback(topicId))
  },
})
