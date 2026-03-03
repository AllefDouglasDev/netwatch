const { ipcRenderer } = require('electron');

const statusIndicator = document.getElementById('status-indicator');
const statusLabel = document.getElementById('status-label');
const lastCheck = document.getElementById('last-check');
const speedtestBtn = document.getElementById('speedtest-btn');
const speedtestResults = document.getElementById('speedtest-results');
const progressContainer = document.getElementById('progress-container');
const progressFill = document.getElementById('progress-fill');
const progressText = document.getElementById('progress-text');
const downloadValue = document.getElementById('download-value');
const testTime = document.getElementById('test-time');

function formatTime(isoString) {
  if (!isoString) return '--';
  const date = new Date(isoString);
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function updateStatus(data) {
  if (data.online === null) {
    statusIndicator.className = 'status-indicator';
    statusLabel.textContent = 'Verificando...';
    lastCheck.textContent = '--';
    return;
  }

  statusIndicator.className = `status-indicator ${data.online ? 'online' : 'offline'}`;
  statusLabel.textContent = data.online ? 'Online' : 'Offline';
  lastCheck.textContent = `Verificado: ${formatTime(data.lastCheck)}`;

  if (data.lastSpeedTest) {
    downloadValue.textContent = `${data.lastSpeedTest.download} Mbps`;
    testTime.textContent = `Testado: ${formatTime(data.lastSpeedTest.timestamp)}`;
    speedtestResults.classList.remove('hidden');
  }
}

ipcRenderer.on('status-update', (event, data) => {
  updateStatus(data);
});

ipcRenderer.on('speedtest-progress', (event, data) => {
  progressContainer.classList.remove('hidden');

  if (data.status === 'starting') {
    progressFill.style.width = '0%';
    progressText.textContent = 'Iniciando...';
  } else if (data.status === 'download') {
    const progress = data.progress * 100;
    progressFill.style.width = `${progress}%`;
    progressText.textContent = 'Testando download...';
  }
});

speedtestBtn.addEventListener('click', async () => {
  speedtestBtn.disabled = true;
  speedtestBtn.textContent = 'Testando...';
  progressContainer.classList.remove('hidden');
  progressFill.style.width = '0%';
  progressText.textContent = 'Iniciando...';

  try {
    const result = await ipcRenderer.invoke('run-speedtest');

    if (result.success) {
      downloadValue.textContent = `${result.result.download} Mbps`;
      testTime.textContent = `Testado: ${formatTime(result.result.timestamp)}`;
      speedtestResults.classList.remove('hidden');
      progressText.textContent = 'Concluido!';
    } else {
      progressText.textContent = `Erro: ${result.error}`;
    }
  } catch (error) {
    progressText.textContent = `Erro: ${error.message}`;
  } finally {
    speedtestBtn.disabled = false;
    speedtestBtn.textContent = 'Testar Velocidade';
    setTimeout(() => {
      progressContainer.classList.add('hidden');
    }, 1500);
  }
});

ipcRenderer.invoke('get-status').then(updateStatus);
