import { app, BrowserWindow, ipcMain, webContents } from 'electron'
import path from 'node:path'

process.env.DIST = path.join(__dirname, '../dist')
process.env.VITE_PUBLIC = app.isPackaged
  ? process.env.DIST
  : path.join(process.env.DIST, '../public')

let monitorWin: BrowserWindow | null = null
let compareWin: BrowserWindow | null = null
let tipsWin: BrowserWindow | null = null

const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']

function createMonitorWindow() {
  monitorWin = new BrowserWindow({
    width: 900,
    height: 700,
    x: 50,
    y: 50,
    title: '监测列表',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  })

  if (VITE_DEV_SERVER_URL) {
    monitorWin.loadURL(VITE_DEV_SERVER_URL + '#monitor')
  } else {
    monitorWin.loadFile(path.join(process.env.DIST!, 'index.html'), { hash: 'monitor' })
  }
}

function createCompareWindow() {
  compareWin = new BrowserWindow({
    width: 1200,
    height: 700,
    x: 970,
    y: 50,
    title: '对比阅读',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  })

  if (VITE_DEV_SERVER_URL) {
    compareWin.loadURL(VITE_DEV_SERVER_URL + '#compare')
  } else {
    compareWin.loadFile(path.join(process.env.DIST!, 'index.html'), { hash: 'compare' })
  }
}

function createTipsWindow() {
  tipsWin = new BrowserWindow({
    width: 500,
    height: 700,
    x: 2190,
    y: 50,
    title: '编辑提示',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  })

  if (VITE_DEV_SERVER_URL) {
    tipsWin.loadURL(VITE_DEV_SERVER_URL + '#tips')
  } else {
    tipsWin.loadFile(path.join(process.env.DIST!, 'index.html'), { hash: 'tips' })
  }
}

ipcMain.on('open-topic', (_event, topicId: string) => {
  if (compareWin) {
    compareWin.webContents.send('topic-selected', topicId)
    compareWin.focus()
  }
  if (tipsWin) {
    tipsWin.webContents.send('topic-selected', topicId)
    tipsWin.focus()
  }
})

interface StatePayload {
  topics: unknown[]
  groups: unknown[]
  selectedTopicId: string | null
}

ipcMain.on('store-state-changed', (event, payload: StatePayload) => {
  const senderId = event.sender.id
  for (const wc of webContents.getAllWebContents()) {
    if (wc.id !== senderId && !wc.isDestroyed()) {
      wc.send('store-state-broadcast', payload)
    }
  }
})

app.whenReady().then(() => {
  createMonitorWindow()
  createCompareWindow()
  createTipsWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMonitorWindow()
      createCompareWindow()
      createTipsWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
