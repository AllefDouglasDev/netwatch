#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { deflateSync } from 'zlib';
import { execSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join(__dirname, '..', 'assets');

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crcData = Buffer.concat([typeBuffer, data]);
  const crc = crc32(crcData);
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc, 0);
  return Buffer.concat([length, typeBuffer, data, crcBuffer]);
}

function crc32(data) {
  let crc = 0xFFFFFFFF;
  const table = getCRC32Table();
  for (let i = 0; i < data.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ data[i]) & 0xFF];
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

let crc32Table = null;
function getCRC32Table() {
  if (crc32Table) return crc32Table;
  crc32Table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    crc32Table[i] = c;
  }
  return crc32Table;
}

function createPNG(width, height, drawFunc) {
  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;
  ihdrData[9] = 6;
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  const ihdr = createChunk('IHDR', ihdrData);

  const rawData = [];
  for (let y = 0; y < height; y++) {
    rawData.push(0);
    for (let x = 0; x < width; x++) {
      const color = drawFunc(x, y, width, height);
      rawData.push(color.r, color.g, color.b, color.a);
    }
  }

  const compressed = deflateSync(Buffer.from(rawData));
  const idat = createChunk('IDAT', compressed);
  const iend = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

// Draw a wifi/signal icon
function drawAppIcon(x, y, width, height) {
  const cx = width / 2;
  const cy = height / 2;
  const scale = width / 512;

  // Normalize coordinates
  const nx = (x - cx) / scale;
  const ny = (y - cy) / scale;

  // Background circle
  const bgRadius = 220;
  const distFromCenter = Math.sqrt(nx * nx + ny * ny);

  if (distFromCenter > bgRadius + 2) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  // Soft edge
  if (distFromCenter > bgRadius - 2) {
    const alpha = Math.max(0, Math.min(255, (bgRadius + 2 - distFromCenter) * 64));
    return { r: 46, g: 204, b: 113, a: Math.round(alpha) };
  }

  // Background gradient (green)
  const gradientT = distFromCenter / bgRadius;
  const r = Math.round(46 - gradientT * 10);
  const g = Math.round(204 - gradientT * 30);
  const b = Math.round(113 - gradientT * 20);

  // Draw wifi arcs (white)
  const arcCenterY = 60;
  const arcDistFromCenter = Math.sqrt(nx * nx + (ny - arcCenterY) * (ny - arcCenterY));

  // Three arcs
  const arcs = [
    { inner: 140, outer: 165, startAngle: -135, endAngle: -45 },
    { inner: 85, outer: 110, startAngle: -135, endAngle: -45 },
    { inner: 30, outer: 55, startAngle: -135, endAngle: -45 },
  ];

  const angle = Math.atan2(ny - arcCenterY, nx) * 180 / Math.PI;

  for (const arc of arcs) {
    if (arcDistFromCenter >= arc.inner && arcDistFromCenter <= arc.outer) {
      if (angle >= arc.startAngle && angle <= arc.endAngle) {
        return { r: 255, g: 255, b: 255, a: 255 };
      }
    }
  }

  // Center dot
  const dotRadius = 35;
  const dotCenterY = 120;
  const dotDist = Math.sqrt(nx * nx + (ny - dotCenterY) * (ny - dotCenterY));
  if (dotDist <= dotRadius) {
    return { r: 255, g: 255, b: 255, a: 255 };
  }

  return { r, g, b, a: 255 };
}

// Create icons of different sizes
const sizes = [16, 32, 64, 128, 256, 512, 1024];
const iconsetDir = path.join(assetsDir, 'icon.iconset');

if (!fs.existsSync(iconsetDir)) {
  fs.mkdirSync(iconsetDir, { recursive: true });
}

console.log('Creating app icons...');

for (const size of sizes) {
  const png = createPNG(size, size, drawAppIcon);
  fs.writeFileSync(path.join(iconsetDir, `icon_${size}x${size}.png`), png);

  // Also create @2x versions for Retina
  if (size <= 512) {
    const png2x = createPNG(size * 2, size * 2, drawAppIcon);
    fs.writeFileSync(path.join(iconsetDir, `icon_${size}x${size}@2x.png`), png2x);
  }
}

// Save a 256x256 PNG for Windows/Linux
const iconPng = createPNG(256, 256, drawAppIcon);
fs.writeFileSync(path.join(assetsDir, 'icon.png'), iconPng);
console.log('Created icon.png (256x256) for Windows/Linux');

// Convert to .icns using iconutil (macOS only)
try {
  execSync(`iconutil -c icns "${iconsetDir}" -o "${path.join(assetsDir, 'icon.icns')}"`, { stdio: 'inherit' });
  console.log('Created icon.icns');

  // Clean up iconset
  fs.rmSync(iconsetDir, { recursive: true });
} catch (e) {
  console.log('iconutil failed, keeping PNG files');
}

// Also create menu bar template icons (simple dot)
function drawMenuBarIcon(x, y, width, height) {
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) / 2 - 2;

  const dx = x - cx + 0.5;
  const dy = y - cy + 0.5;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist <= radius) {
    return { r: 0, g: 0, b: 0, a: 255 };
  }
  return { r: 0, g: 0, b: 0, a: 0 };
}

fs.writeFileSync(path.join(assetsDir, 'onlineTemplate.png'), createPNG(16, 16, drawMenuBarIcon));
fs.writeFileSync(path.join(assetsDir, 'onlineTemplate@2x.png'), createPNG(32, 32, drawMenuBarIcon));
fs.writeFileSync(path.join(assetsDir, 'offlineTemplate.png'), createPNG(16, 16, drawMenuBarIcon));
fs.writeFileSync(path.join(assetsDir, 'offlineTemplate@2x.png'), createPNG(32, 32, drawMenuBarIcon));

console.log('Created menu bar icons');
console.log('Done!');
