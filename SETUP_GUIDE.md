# DNSTT Client GUI - Setup Guide

## Prerequisites

1. **Node.js** (v16 or higher)
   - Download from: https://nodejs.org/
   - Verify installation: `node --version`

2. **DNSTT Client Binary**
   - Download `dnstt-client.exe` from the official DNSTT releases
   - GitHub: https://github.com/database64128/dnstt-go/releases
   - Or compile from source

## Project Structure

Create a new folder for your project with this structure:

```
dnstt-client-gui/
├── package.json
├── main.js
├── preload.js
├── index.html
├── app.js
├── binaries/
│   └── dnstt-client.exe    (Place the DNSTT binary here)
└── assets/
    └── icon.png            (Optional: Your app icon)
```

## Step-by-Step Setup

### 1. Create Project Folder

```bash
mkdir dnstt-client-gui
cd dnstt-client-gui
```

### 2. Copy All Files

Copy the following files I provided into your project folder:

- `package.json`
- `main.js`
- `preload.js`
- `index.html`
- `app.js`

### 3. Create Binaries Folder

```bash
mkdir binaries
```

### 4. Download DNSTT Client

1. Visit: https://github.com/database64128/dnstt-go/releases
2. Download the Windows binary (`dnstt-client-windows-amd64.exe`)
3. Rename it to `dnstt-client.exe`
4. Place it in the `binaries/` folder

### 5. Install Dependencies

```bash
npm install
```

This will install:

- Electron
- Electron Builder (for creating installers)

### 6. Run the Application

**Development Mode:**

```bash
npm start
```

**Development Mode with DevTools:**

```bash
npm run dev
```

## Building the Application

### Create Windows Installer

```bash
npm run build:win
```

This will create:

- An installer in `dist/` folder
- Portable executable
- Installation files

The installer will be named something like:

- `DNSTT Client Setup 1.0.0.exe`

### Distribution

After building, you can distribute the installer to users. The installer includes:

- The Electron app
- DNSTT client binary
- All dependencies

Users just need to:

1. Run the installer
2. Launch "DNSTT Client" from Start Menu
3. Enter their server details and connect

## Configuration

### Customizing the App

**Change App Name/Version:**
Edit `package.json`:

```json
{
  "name": "your-app-name",
  "version": "1.0.0",
  "description": "Your description"
}
```

**Add App Icon:**

1. Create an icon file (`.ico` for Windows, `.png` for development)
2. Place it in `assets/` folder
3. Update `package.json` build section:

```json
"win": {
  "icon": "assets/icon.ico"
}
```

## Usage

1. **First Launch:**
   - Enter DNS Server IP (your DNSTT server)
   - Enter Domain (configured on your server)
   - Enter Local Port (default: 7000)
   - Click "Save" to save the profile

2. **Connect:**
   - Click "Connect" button
   - Check logs for connection status
   - Once connected, configure your apps to use SOCKS5 proxy at `127.0.0.1:7000`

3. **Save Multiple Profiles:**
   - Configure different servers
   - Give each a unique name
   - Switch between them easily

## Troubleshooting

### Binary Not Found Error

If you see "Binary not found" in logs:

1. Check that `dnstt-client.exe` is in the `binaries/` folder
2. Ensure the file is named exactly `dnstt-client.exe`
3. Try running `npm run dev` to see the full path

### Connection Fails

1. Check your server IP and domain are correct
2. Ensure your DNSTT server is running
3. Check firewall settings
4. Verify DNS port (usually 53) is accessible

### Application Won't Start

1. Make sure Node.js is installed: `node --version`
2. Delete `node_modules/` and run `npm install` again
3. Check for errors in console when running `npm start`

## Advanced Configuration

### Changing DNSTT Arguments

Edit `main.js`, look for the `args` array in the `connect-dnstt` handler:

```javascript
const args = [
  "-udp",
  `${config.dnsServer}:${config.dnsPort}`,
  config.domain,
  `127.0.0.1:${config.localPort}`,
];
```

Add any additional DNSTT flags you need.

### Auto-Start on Windows Boot

You can add the application to Windows startup:

1. Press `Win + R`
2. Type `shell:startup`
3. Create a shortcut to your installed app

## Security Notes

- This app runs DNSTT client locally on your machine
- Connection profiles are stored in localStorage (not encrypted)
- The DNSTT binary runs with your user permissions
- Always download DNSTT from official sources

## Support

For issues with:

- **This GUI application**: Check the logs in the app
- **DNSTT client itself**: Visit https://github.com/database64128/dnstt-go
- **Building/packaging**: Check Electron documentation

## License

This GUI wrapper is provided as-is. DNSTT itself has its own license - please check the official repository.
