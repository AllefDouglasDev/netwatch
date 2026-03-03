import isOnline from 'is-online';
import { CONFIG } from './config.js';
import { notifyOffline, notifyOnline } from './notifier.js';

export class InternetMonitor {
  constructor(onStatusChange) {
    this.wasOnline = null;
    this.intervalId = null;
    this.onStatusChange = onStatusChange;
  }

  log(message) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${message}`);
  }

  async checkConnection() {
    try {
      const online = await isOnline({ timeout: CONFIG.CHECK_TIMEOUT });

      if (this.wasOnline === null) {
        this.wasOnline = online;
        this.log(`Estado inicial: ${online ? 'Online' : 'Offline'}`);
        if (this.onStatusChange) {
          this.onStatusChange(online);
        }
        return;
      }

      if (online !== this.wasOnline) {
        if (online) {
          this.log('Conexão restaurada');
          notifyOnline();
        } else {
          this.log('Conexão perdida');
          notifyOffline();
        }
        this.wasOnline = online;
        if (this.onStatusChange) {
          this.onStatusChange(online);
        }
      }
    } catch (error) {
      this.log(`Erro ao verificar conexão: ${error.message}`);
    }
  }

  start() {
    this.log('Iniciando monitoramento de internet...');
    this.checkConnection();
    this.intervalId = setInterval(
      () => this.checkConnection(),
      CONFIG.POLL_INTERVAL
    );
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.log('Monitoramento encerrado');
    }
  }
}
