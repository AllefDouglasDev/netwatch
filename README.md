# NetWatch

A lightweight menu bar application that monitors your internet connection and notifies you when it goes offline or comes back online.

<p align="center">
  <img src="assets/screenshot.png" alt="NetWatch Screenshot" width="400">
</p>

## Features

- **Real-time Monitoring** - Continuously checks your internet connection status
- **Menu Bar Integration** - Lives in your system tray/menu bar for easy access
- **Desktop Notifications** - Get notified immediately when your connection drops or recovers
- **Speed Test** - Built-in download speed test powered by Fast.com
- **Cross-Platform** - Works on macOS, Windows, and Linux

## Installation

Download the latest release for your platform from the [Releases](../../releases) page:

- **macOS**: `NetWatch-x.x.x.dmg` or `NetWatch-x.x.x-mac.zip`
- **Windows**: `NetWatch-Setup-x.x.x.exe`
- **Linux**: `NetWatch-x.x.x.AppImage` or `NetWatch-x.x.x.deb`

## Development

### Prerequisites

- Node.js 18 or higher
- npm

### Setup

```bash
# Clone the repository
git clone https://github.com/your-username/netwatch.git
cd netwatch

# Install dependencies
npm install

# Run in development mode
npm run dev
```

### Building

```bash
# Build for macOS
npm run build:mac

# Build for Windows
npm run build:win

# Build for Linux
npm run build:linux
```

Build outputs are placed in the `release/` directory.

## How It Works

NetWatch periodically pings external servers to verify your internet connectivity. When a change in status is detected, it updates the menu bar icon and sends a system notification.

The speed test feature uses Fast.com's infrastructure to measure your download speed.

## License

MIT
