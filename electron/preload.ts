import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  openFileDialog: () => ipcRenderer.invoke('open-file-dialog'),
  saveFileDialog: (defaultPath?: string) => ipcRenderer.invoke('save-file-dialog', defaultPath)
})

// TypeScript类型声明
declare global {
  interface Window {
    electronAPI: {
      getAppVersion: () => Promise<string>
      openFileDialog: () => Promise<string[]>
      saveFileDialog: (defaultPath?: string) => Promise<string | undefined>
    }
  }
}
