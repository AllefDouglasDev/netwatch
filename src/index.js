import { InternetMonitor } from './monitor.js';

const monitor = new InternetMonitor();

function shutdown() {
  monitor.stop();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

monitor.start();
