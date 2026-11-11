#!/usr/bin/env bash
set -e

echo "=========================================================="
echo "  BABYLON TACTICAL MULTIVIEW // LAUNCHER                   "
echo "=========================================================="

# Automatically switch to Node >= 20 via nvm if available
if [ -s "$HOME/.nvm/nvm.sh" ]; then
    export NVM_DIR="$HOME/.nvm"
    source "$NVM_DIR/nvm.sh"
    nvm use 22 2>/dev/null || nvm use 20 2>/dev/null || true
fi

# Fallback: check PATH directly
if [ -d "$HOME/.nvm/versions/node/v22.23.4/bin" ]; then
    export PATH="$HOME/.nvm/versions/node/v22.23.4/bin:$PATH"
elif [ -d "$HOME/.nvm/versions/node/v20.20.2/bin" ]; then
    export PATH="$HOME/.nvm/versions/node/v20.20.2/bin:$PATH"
fi

if ! command -v node &> /dev/null; then
    echo "[!] Node.js n'a pas été détecté sur votre système."
    echo "[!] Veuillez installer Node.js v20+ depuis https://nodejs.org"
    exit 1
fi

NODE_MAJOR=$(node -v | cut -d'.' -f1 | tr -d 'v')
if [ "$NODE_MAJOR" -lt 18 ]; then
    echo "[!] Attention : Node.js $NODE_MAJOR détecté. Next.js 16 requiert Node >= 20.9.0."
    echo "[!] Veuillez exécuter: nvm use 22 ou installer Node 20+."
fi

echo "[✓] Node.js actif : $(node -v)"

# Install dependencies if node_modules does not exist
if [ ! -d "node_modules" ]; then
    echo "[*] Installation initiale des dépendances (npm install)..."
    npm install
fi

echo "[*] Démarrage du serveur tactique sur http://localhost:3000 ..."
echo "[*] Appuyez sur Ctrl+C pour arrêter le serveur à tout moment."
npm run dev
