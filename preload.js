const { contextBridge, ipcRenderer } = require("electron");

// Expose protected methods to renderer process
contextBridge.exposeInMainWorld("electronAPI", {
  // Connect to DNSTT server
  connect: (config) => ipcRenderer.invoke("connect-dnstt", config),

  // Disconnect from DNSTT server
  disconnect: () => ipcRenderer.invoke("disconnect-dnstt"),

  // Check if binary exists
  checkBinary: () => ipcRenderer.invoke("check-binary"),

  // Listen for logs from DNSTT process
  onLog: (callback) => {
    const subscription = (event, data) => callback(data);
    ipcRenderer.on("dnstt-log", subscription);
    return () => ipcRenderer.removeListener("dnstt-log", subscription);
  },

  // Listen for disconnection events
  onDisconnected: (callback) => {
    const subscription = (event, data) => callback(data);
    ipcRenderer.on("dnstt-disconnected", subscription);
    return () => ipcRenderer.removeListener("dnstt-disconnected", subscription);
  },

  // Remove listeners (deprecated, kept for compatibility)
  removeLogListener: () => {
    ipcRenderer.removeAllListeners("dnstt-log");
  },

  removeDisconnectedListener: () => {
    ipcRenderer.removeAllListeners("dnstt-disconnected");
  },
});
