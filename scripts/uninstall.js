#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const appName = 'NetWatch';
const bundleId = 'com.netwatch.app';
const oldBundleId = 'com.internet-warner';

const launchAgentDir = path.join(process.env.HOME, 'Library', 'LaunchAgents');
const plistPath = path.join(launchAgentDir, `${bundleId}.plist`);
const oldPlistPath = path.join(launchAgentDir, `${oldBundleId}.plist`);
const appPath = `/Applications/${appName}.app`;

function log(msg) {
  console.log(`[uninstall] ${msg}`);
}

function unloadAndRemove(plistFile) {
  if (fs.existsSync(plistFile)) {
    try {
      execSync(`launchctl unload "${plistFile}" 2>/dev/null`, { stdio: 'ignore' });
    } catch (e) {}

    try {
      fs.unlinkSync(plistFile);
      log(`Removido: ${path.basename(plistFile)}`);
    } catch (e) {}
  }
}

function main() {
  log(`Removendo ${appName}...`);

  // Kill running processes
  try {
    execSync(`pkill -f "${appName}"`, { stdio: 'ignore' });
    log('Processo encerrado');
  } catch (e) {}

  // Kill old Electron processes
  try {
    execSync('pkill -f "Electron.*internet-warner"', { stdio: 'ignore' });
  } catch (e) {}

  // Unload and remove launch agents
  unloadAndRemove(plistPath);
  unloadAndRemove(oldPlistPath);

  // Remove app from /Applications
  if (fs.existsSync(appPath)) {
    try {
      execSync(`rm -rf "${appPath}"`, { stdio: 'ignore' });
      log('App removido de /Applications');
    } catch (e) {
      log('Erro ao remover app (pode precisar de permissão)');
    }
  }

  log('');
  log('✓ Desinstalação concluída!');
}

main();
