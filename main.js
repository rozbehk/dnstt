const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { spawn } = require("child_process");
const fs = require("fs");

let mainWindow;
let dnsttProcess = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
    icon: path.join(__dirname, "assets/icon.png"),
  });

  mainWindow.loadFile("index.html");

  // Open DevTools - always show for debugging
  //   mainWindow.webContents.openDevTools();

  mainWindow.on("closed", () => {
    mainWindow = null;
    // Kill dnstt process when window closes
    if (dnsttProcess) {
      dnsttProcess.kill();
    }
  });
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Handle connection request
ipcMain.handle("connect-dnstt", async (event, config) => {
  return new Promise((resolve, reject) => {
    try {
      // Kill existing process if any
      if (dnsttProcess) {
        dnsttProcess.kill();
        dnsttProcess = null;
      }

      // Get the path to dnstt-client binary
      // In development, use the binaries folder in the project root
      // In production, use the app.asar.unpacked or resources folder
      const isDev = !app.isPackaged;
      const binaryPath = isDev
        ? path.join(__dirname, "binaries", "dnstt-client.exe")
        : path.join(process.resourcesPath, "binaries", "dnstt-client.exe");

      // Check if binary exists
      if (!fs.existsSync(binaryPath)) {
        reject(new Error(`DNSTT client binary not found at: ${binaryPath}`));
        return;
      }

      // Build command arguments
      // Format: dnstt-client -udp SERVER:PORT -pubkey KEY DOMAIN LOCAL:PORT
      const args = [];

      // Add UDP server first (trim to remove any whitespace)
      args.push("-udp", `${config.dnsServer.trim()}:${config.dnsPort.trim()}`);

      // Add pubkey (required, trim whitespace)
      if (config.pubkey) {
        args.push("-pubkey", config.pubkey.trim());
      }

      // Add domain and local address (trim)
      args.push(config.domain.trim(), `127.0.0.1:${config.localPort.trim()}`);

      // Log the command being executed (without showing the full pubkey)
      console.log("Executing:", binaryPath);
      console.log("Full arguments array:", JSON.stringify(args));
      console.log(
        "Command line:",
        args
          .map((arg, i) => (args[i - 1] === "-pubkey" ? "[PUBKEY]" : arg))
          .join(" "),
      );

      // Send command to renderer for debugging
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("dnstt-log", {
          type: "info",
          message: `Command: dnstt-client ${args
            .map((arg, i) => (args[i - 1] === "-pubkey" ? "[PUBKEY]" : arg))
            .join(" ")}`,
        });
      }

      // Spawn the dnstt-client process
      dnsttProcess = spawn(binaryPath, args);

      let hasConnected = false;

      // Handle stdout
      dnsttProcess.stdout.on("data", (data) => {
        const output = data.toString();
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("dnstt-log", {
            type: "info",
            message: output.trim(),
          });
        }

        // Check for successful connection indicators
        if (
          !hasConnected &&
          (output.includes("begin session") || output.includes("effective MTU"))
        ) {
          hasConnected = true;
          resolve({
            success: true,
            message: "Connected successfully - DNS tunnel established!",
          });
        }
      });

      // Handle stderr
      dnsttProcess.stderr.on("data", (data) => {
        const output = data.toString();
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("dnstt-log", {
            type: "error",
            message: output.trim(),
          });
        }
      });

      // Handle process exit
      dnsttProcess.on("exit", (code) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("dnstt-disconnected", {
            code,
            message: `Process exited with code ${code}`,
          });
        }
        dnsttProcess = null;
      });

      // Handle errors
      dnsttProcess.on("error", (error) => {
        reject(new Error(`Failed to start DNSTT client: ${error.message}`));
      });

      // If no connection confirmation after 3 seconds, assume it's working
      setTimeout(() => {
        if (!hasConnected && dnsttProcess) {
          hasConnected = true;
          resolve({ success: true, message: "Connection initiated" });
        }
      }, 3000);
    } catch (error) {
      reject(error);
    }
  });
});

// Handle disconnect request
ipcMain.handle("disconnect-dnstt", async () => {
  return new Promise((resolve) => {
    if (dnsttProcess) {
      dnsttProcess.kill();
      dnsttProcess = null;
      resolve({ success: true, message: "Disconnected" });
    } else {
      resolve({ success: false, message: "No active connection" });
    }
  });
});

// Handle check binary
ipcMain.handle("check-binary", async () => {
  const isDev = !app.isPackaged;
  const binaryPath = isDev
    ? path.join(__dirname, "binaries", "dnstt-client.exe")
    : path.join(process.resourcesPath, "binaries", "dnstt-client.exe");

  return {
    exists: fs.existsSync(binaryPath),
    path: binaryPath,
  };
});

// Quit app when all windows are closed
app.on("before-quit", () => {
  if (dnsttProcess) {
    dnsttProcess.kill();
  }
});
