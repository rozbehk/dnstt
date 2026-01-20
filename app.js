// State
let isConnected = false;
let isConnecting = false;
let logs = [];
let profiles = [];
let currentProfile = {
  name: "Default",
  dnsServer: "",
  dnsPort: "53",
  domain: "",
  localPort: "7000",
  pubkey: "",
};

// Load profiles from localStorage
function loadProfiles() {
  const saved = localStorage.getItem("dnstt-profiles");
  if (saved) {
    profiles = JSON.parse(saved);
    renderProfiles();
  }
}

// Check if binary exists
async function checkBinary() {
  try {
    const result = await window.electronAPI.checkBinary();
    if (!result.exists) {
      addLog(`Binary not found at: ${result.path}`, "error");
      addLog("Please place dnstt-client.exe in the binaries folder", "error");
    } else {
      addLog("DNSTT client binary found", "success");
    }
  } catch (error) {
    addLog("Error checking binary: " + error.message, "error");
  }
}

// Add log entry
function addLog(message, type = "info") {
  const timestamp = new Date().toLocaleTimeString();
  logs.push({ timestamp, message, type });

  // Keep only last 100 logs
  if (logs.length > 100) {
    logs = logs.slice(-100);
  }

  renderLogs();
}

// Render logs
function renderLogs() {
  const container = document.getElementById("logContainer");

  if (logs.length === 0) {
    container.innerHTML = '<div class="empty-state">No logs yet...</div>';
    return;
  }

  container.innerHTML = logs
    .map(
      (log) => `
    <div class="log-entry log-${log.type}">
      <span class="log-time">[${log.timestamp}]</span> ${escapeHtml(log.message)}
    </div>
  `,
    )
    .join("");

  // Auto-scroll to bottom
  container.scrollTop = container.scrollHeight;
}

// Render profiles
function renderProfiles() {
  const container = document.getElementById("profileList");

  if (profiles.length === 0) {
    container.innerHTML = '<div class="empty-state">No saved profiles</div>';
    return;
  }

  container.innerHTML = profiles
    .map(
      (profile, idx) => `
    <button class="profile-btn" onclick="loadProfile(${idx})">
      <div class="profile-name">${escapeHtml(profile.name)}</div>
      <div class="profile-server">${escapeHtml(profile.dnsServer)}</div>
    </button>
  `,
    )
    .join("");
}

// Load profile
function loadProfile(index) {
  currentProfile = { ...profiles[index] };

  // Update form
  document.getElementById("profileName").value = currentProfile.name;
  document.getElementById("dnsServer").value = currentProfile.dnsServer;
  document.getElementById("dnsPort").value = currentProfile.dnsPort;
  document.getElementById("domain").value = currentProfile.domain;
  document.getElementById("localPort").value = currentProfile.localPort;
  document.getElementById("pubkey").value = currentProfile.pubkey || "";

  addLog(`Loaded profile: ${currentProfile.name}`, "info");
}

// Save profile
function saveProfile() {
  // Get current form values
  currentProfile = {
    name: document.getElementById("profileName").value,
    dnsServer: document.getElementById("dnsServer").value,
    dnsPort: document.getElementById("dnsPort").value,
    domain: document.getElementById("domain").value,
    localPort: document.getElementById("localPort").value,
    pubkey: document.getElementById("pubkey").value,
  };

  // Check if profile exists
  const existingIndex = profiles.findIndex(
    (p) => p.name === currentProfile.name,
  );

  if (existingIndex >= 0) {
    profiles[existingIndex] = currentProfile;
    addLog(`Profile "${currentProfile.name}" updated`, "success");
  } else {
    profiles.push(currentProfile);
    addLog(`Profile "${currentProfile.name}" saved`, "success");
  }

  // Save to localStorage
  localStorage.setItem("dnstt-profiles", JSON.stringify(profiles));
  renderProfiles();
}

// Connect
async function connect() {
  if (isConnected) {
    await disconnect();
    return;
  }

  // Get current form values
  const dnsServer = document.getElementById("dnsServer").value;
  const dnsPort = document.getElementById("dnsPort").value;
  const domain = document.getElementById("domain").value;
  const localPort = document.getElementById("localPort").value;
  const pubkey = document.getElementById("pubkey").value;

  if (!dnsServer || !domain) {
    addLog("Please fill in DNS Server and Domain fields", "error");
    return;
  }

  isConnecting = true;
  updateUI();

  addLog("Connecting to DNSTT server...", "info");
  addLog(`DNS Server: ${dnsServer}:${dnsPort}`, "info");
  addLog(`Domain: ${domain}`, "info");
  addLog(`Local Port: ${localPort}`, "info");

  try {
    const config = {
      dnsServer,
      dnsPort,
      domain,
      localPort,
      pubkey,
    };

    const result = await window.electronAPI.connect(config);

    if (result.success) {
      isConnected = true;
      addLog(result.message, "success");
      addLog(`SOCKS5 proxy listening on 127.0.0.1:${localPort}`, "success");
    }
  } catch (error) {
    addLog(`Connection failed: ${error.message}`, "error");
  } finally {
    isConnecting = false;
    updateUI();
  }
}

// Disconnect
async function disconnect() {
  addLog("Disconnecting...", "info");

  try {
    const result = await window.electronAPI.disconnect();

    if (result.success) {
      isConnected = false;
      addLog(result.message, "info");
    }
  } catch (error) {
    addLog(`Disconnect failed: ${error.message}`, "error");
  } finally {
    updateUI();
  }
}

// Update UI
function updateUI() {
  const statusIcon = document.getElementById("statusIcon");
  const statusText = document.getElementById("statusText");
  const connectBtn = document.getElementById("connectBtn");

  if (isConnected) {
    statusIcon.textContent = "📶";
    statusText.textContent = "Connected";
    statusText.className = "status connected";
    connectBtn.textContent = "⏹ Disconnect";
    connectBtn.className = "btn-disconnect";
    connectBtn.disabled = false;
    connectBtn.onclick = disconnect;
  } else if (isConnecting) {
    statusIcon.textContent = "⏳";
    statusText.textContent = "Connecting...";
    statusText.className = "status connecting";
    connectBtn.disabled = true;
  } else {
    statusIcon.textContent = "📡";
    statusText.textContent = "Not Connected";
    statusText.className = "status disconnected";
    connectBtn.textContent = "▶ Connect";
    connectBtn.className = "btn-connect";
    connectBtn.disabled = false;
    connectBtn.onclick = connect;
  }
}

// Toggle settings
function toggleSettings() {
  const settings = document.getElementById("advancedSettings");
  settings.classList.toggle("hidden");
}

// Escape HTML
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Initialize
window.addEventListener("DOMContentLoaded", () => {
  loadProfiles();
  checkBinary();

  // Listen for logs from DNSTT process
  window.electronAPI.onLog((data) => {
    addLog(data.message, data.type);
  });

  // Listen for disconnection events
  window.electronAPI.onDisconnected((data) => {
    isConnected = false;
    isConnecting = false;
    updateUI();
    addLog(data.message, "info");
  });

  addLog("Application started", "info");
});
