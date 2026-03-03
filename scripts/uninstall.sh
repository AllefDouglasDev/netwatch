#!/bin/bash

SERVICE_LABEL="com.internet-warner"
PLIST_NAME="${SERVICE_LABEL}.plist"
LAUNCH_AGENTS_DIR="$HOME/Library/LaunchAgents"
LOGS_DIR="$HOME/Library/Logs/internet-warner"
PLIST_PATH="$LAUNCH_AGENTS_DIR/$PLIST_NAME"

echo "Desinstalando Internet Warner..."

# Parar serviço se estiver rodando
if launchctl list | grep -q "$SERVICE_LABEL"; then
    echo "Parando serviço..."
    launchctl unload "$PLIST_PATH" 2>/dev/null || true
fi

# Remover plist
if [ -f "$PLIST_PATH" ]; then
    rm "$PLIST_PATH"
    echo "Plist removido: $PLIST_PATH"
fi

# Perguntar sobre logs
echo ""
read -p "Deseja remover os logs? (s/N) " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Ss]$ ]]; then
    rm -rf "$LOGS_DIR"
    echo "Logs removidos: $LOGS_DIR"
fi

echo ""
echo "✓ Internet Warner desinstalado com sucesso"
