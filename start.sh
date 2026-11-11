#!/usr/bin/env bash
set -e

echo "=========================================================="
echo "  BABYLON TACTICAL MULTIVIEW // LAUNCHER                   "
echo "=========================================================="

# Check if node is installed
if ! command -v node &> /dev/null; then
    echo "[!] Node.js n'a pas été détecté sur votre système."
    echo "[!] Veuillez installer Node.js v18+ ou v20+ depuis https://nodejs.org"
    exit 1
fi

echo "[✓] Node.js détecté : $(node -v)"

# Install dependencies if node_modules does not exist
if [ ! -d "node_modules" ]; then
    echo "[*] Installation initiale des dépendances (npm install)..."
    npm install
fi

echo "[*] Démarrage du serveur tactique sur http://localhost:3000 ..."
echo "[*] Appuyez sur Ctrl+C pour arrêter le serveur à tout moment."
npm run dev
