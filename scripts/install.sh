#!/bin/bash

set -e

SERVICE_LABEL="com.internet-warner"
PLIST_NAME="${SERVICE_LABEL}.plist"
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
LAUNCH_AGENTS_DIR="$HOME/Library/LaunchAgents"
LOGS_DIR="$HOME/Library/Logs/internet-warner"

# Detectar caminho do Node
NODE_PATH=$(which node)
if [ -z "$NODE_PATH" ]; then
    echo "Erro: Node.js não encontrado. Instale o Node.js primeiro."
    exit 1
fi

echo "Usando Node.js em: $NODE_PATH"
echo "Diretório do projeto: $PROJECT_DIR"

# Criar diretório de logs
mkdir -p "$LOGS_DIR"
echo "Diretório de logs criado: $LOGS_DIR"

# Criar diretório LaunchAgents se não existir
mkdir -p "$LAUNCH_AGENTS_DIR"

# Parar serviço existente se estiver rodando
if launchctl list | grep -q "$SERVICE_LABEL"; then
    echo "Parando serviço existente..."
    launchctl unload "$LAUNCH_AGENTS_DIR/$PLIST_NAME" 2>/dev/null || true
fi

# Copiar e configurar plist
PLIST_SOURCE="$PROJECT_DIR/launchd/$PLIST_NAME"
PLIST_DEST="$LAUNCH_AGENTS_DIR/$PLIST_NAME"

# Substituir placeholders
sed -e "s|__NODE_PATH__|$NODE_PATH|g" \
    -e "s|__PROJECT_PATH__|$PROJECT_DIR|g" \
    -e "s|__HOME__|$HOME|g" \
    "$PLIST_SOURCE" > "$PLIST_DEST"

echo "Plist instalado em: $PLIST_DEST"

# Carregar serviço
launchctl load "$PLIST_DEST"
echo "Serviço carregado com sucesso!"

# Verificar status
sleep 1
if launchctl list | grep -q "$SERVICE_LABEL"; then
    echo "✓ Internet Warner está rodando"
    echo ""
    echo "Para ver os logs:"
    echo "  tail -f $LOGS_DIR/output.log"
else
    echo "✗ Erro: Serviço não iniciou corretamente"
    echo "Verifique os logs em: $LOGS_DIR/error.log"
    exit 1
fi
