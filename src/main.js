import { app, ipcMain, nativeImage } from 'electron';
import { menubar } from 'menubar';
import path from 'path';
import { fileURLToPath } from 'url';
import { InternetMonitor } from './monitor.js';
import { runSpeedTest } from './speedtest.js';

// Memory optimization flags
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-software-rasterizer');
app.commandLine.appendSwitch('disable-dev-shm-usage');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=64');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mb;
let monitor;
let currentStatus = { online: null, lastCheck: null };
let lastSpeedTest = null;

function getIconPath(online) {
  const iconName = online ? 'online' : 'offline';
  return path.join(__dirname, '..', 'assets', `${iconName}Template.png`);
}

function updateTrayIcon(online) {
  if (mb && mb.tray) {
    const iconPath = getIconPath(online);
    const icon = nativeImage.createFromPath(iconPath);
    icon.setTemplateImage(true);
    mb.tray.setImage(icon);
  }
}

function sendStatusToRenderer() {
  if (mb && mb.window && !mb.window.isDestroyed()) {
    mb.window.webContents.send('status-update', {
      ...currentStatus,
      lastSpeedTest
    });
  }
}

app.whenReady().then(() => {
  const iconPath = getIconPath(true);

  mb = menubar({
    index: `file://${path.join(__dirname, '..', 'ui', 'index.html')}`,
    icon: iconPath,
    preloadWindow: false,
    browserWindow: {
      width: 240,
      height: 180,
      resizable: false,
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: false
      }
    }
  });

  mb.on('ready', () => {
    console.log('Menu bar app ready');

    monitor = new InternetMonitor((online) => {
      currentStatus = {
        online,
        lastCheck: new Date().toISOString()
      };
      updateTrayIcon(online);
      sendStatusToRenderer();
    });

    monitor.start();
  });

  mb.on('show', () => {
    sendStatusToRenderer();
  });

  ipcMain.handle('get-status', () => {
    return {
      ...currentStatus,
      lastSpeedTest
    };
  });

  ipcMain.handle('run-speedtest', async (event) => {
    try {
      mb.window.webContents.send('speedtest-progress', { status: 'starting' });

      const result = await runSpeedTest((progress) => {
        mb.window.webContents.send('speedtest-progress', progress);
      });

      lastSpeedTest = {
        ...result,
        timestamp: new Date().toISOString()
      };

      return { success: true, result: lastSpeedTest };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

});

app.on('window-all-closed', (e) => {
  e.preventDefault();
});
