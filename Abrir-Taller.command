#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export PORT=4321
url="http://127.0.0.1:$PORT"
if curl --silent --max-time 2 "$url/" | grep -q 'Santa en la nube'; then
  open "$url/"
  exit 0
fi
if ! command -v npm >/dev/null; then
  echo "Instala Node.js 22.12 o posterior para abrir el taller."
  exit 1
fi
if [[ ! -d node_modules ]]; then npm ci; fi
npm run build
( for n in {1..50}; do
    if curl --silent --max-time 2 "$url/" | grep -q 'Santa en la nube'; then open "$url/"; exit 0; fi
    sleep 0.25
  done ) &
echo "Mantén abierta esta ventana mientras usas el taller. Pulsa Control y C para cerrar el servidor."
exec npm start
