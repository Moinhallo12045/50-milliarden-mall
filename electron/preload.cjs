const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopApp', {
  isElectron: true,
  platform: process.platform,
  quit: () => ipcRenderer.send('desktop:quit'),
  openExternal: (url) => ipcRenderer.send('desktop:openExternal', url),
  lockPointer: () => ipcRenderer.send('desktop:lockPointer'),
  submitFeedback: (webhookUrl, payload) =>
    ipcRenderer.invoke('desktop:submitFeedback', webhookUrl, payload),
  feedbackRequest: (endpointUrl, payload) =>
    ipcRenderer.invoke('desktop:feedbackRequest', endpointUrl, payload),
});
