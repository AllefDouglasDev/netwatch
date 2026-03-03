#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, '..');
const appName = 'NetWatch';
const bundleId = 'com.netwatch.app';

const launchAgentDir = path.join(process.env.HOME, 'Library', 'LaunchAgents');
const plistPath = path.join(launchAgentDir, `${bundleId}.plist`);
const applicationsDir = '/Applications';
const appPath = path.join(applicationsDir, `${appName}.app`);
const builtAppPath = path.join(projectRoot, 'dist', 'mac-arm64', `${appName}.app`);
const builtAppPathIntel = path.join(projectRoot, 'dist', 'mac', `${appName}.app`);

function log(msg) {
  console.log(`[install] ${msg}`);
}

function getBuiltAppPath() {
  if (fs.existsSync(builtAppPath)) return builtAppPath;
  if (fs.existsSync(builtAppPathIntel)) return builtAppPathIntel;
  return null;
}

function copyApp() {
  const srcApp = getBuiltAppPath();
  if (!srcApp) {
    throw new Error('App não foi compilado. Execute npm run build primeiro.');
  }

  log(`Copiando app para ${applicationsDir}...`);

  // Remove old version if exists
  if (fs.existsSync(appPath)) {
    execSync(`rm -rf "${appPath}"`, { stdio: 'ignore' });
  }

  // Copy new version
  execSync(`cp -R "${srcApp}" "${appPath}"`, { stdio: 'inherit' });
  log('App instalado em /Applications');
}

function createLaunchAgent() {
  if (!fs.existsSync(launchAgentDir)) {
    fs.mkdirSync(launchAgentDir, { recursive: true });
  }

  const execPath = path.join(appPath, 'Contents', 'MacOS', appName);

  const plistContent = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${bundleId}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${execPath}</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <false/>
  <key>StandardOutPath</key>
  <string>/tmp/${bundleId}.log</string>
  <key>StandardErrorPath</key>
  <string>/tmp/${bundleId}.error.log</string>
</dict>
</plist>`;

  fs.writeFileSync(plistPath, plistContent);
  log('Launch Agent criado');
}

function unloadOldAgents() {
  // Unload old internet-warner agent
  try {
    const oldPlist = path.join(launchAgentDir, 'com.internet-warner.plist');
    execSync(`launchctl unload "${oldPlist}" 2>/dev/null`, { stdio: 'ignore' });
    if (fs.existsSync(oldPlist)) {
      fs.unlinkSync(oldPlist);
      log('Agent antigo (internet-warner) removido');
    }
  } catch (e) {}

  // Unload current agent
  try {
    execSync(`launchctl unload "${plistPath}" 2>/dev/null`, { stdio: 'ignore' });
  } catch (e) {}
}

function killOldProcesses() {
  try {
    execSync('pkill -f "Electron.*internet-warner"', { stdio: 'ignore' });
  } catch (e) {}
  try {
    execSync(`pkill -f "${appName}"`, { stdio: 'ignore' });
  } catch (e) {}
}

function loadAgent() {
  try {
    execSync(`launchctl load "${plistPath}"`, { stdio: 'inherit' });
    log('Launch Agent carregado');
  } catch (e) {
    log('Erro ao carregar Launch Agent');
  }
}

function main() {
  log(`Instalando ${appName}...`);

  // Kill old processes
  killOldProcesses();

  // Unload old agents
  unloadOldAgents();

  // Copy app to /Applications
  copyApp();

  // Create launch agent
  createLaunchAgent();

  // Load and start
  loadAgent();

  log('');
  log('✓ Instalação concluída!');
  log(`✓ ${appName} instalado em /Applications`);
  log('✓ Iniciará automaticamente ao ligar o Mac');
  log(`✓ Logs: /tmp/${bundleId}.log`);
}

main();
