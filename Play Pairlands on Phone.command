#!/bin/zsh
set -e
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  for runtime in "$HOME"/.nvm/versions/node/v*/bin/node(NOn); do
    export PATH="${runtime:h}:$PATH"
    break
  done
fi
if ! command -v node >/dev/null; then
  echo 'Node.js was not found. Start this launcher from a terminal with Node.js on the path.'
  read -r '?Press Return to close.'
  exit 1
fi
exec node tools/phone-preview.mjs "$@"
