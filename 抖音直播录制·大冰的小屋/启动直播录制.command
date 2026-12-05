#!/bin/zsh
set -eu
cd "${0:A:h}/app"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || ! command -v npm >/dev/null; then
  echo "请先从 https://nodejs.org 安装 Node.js 22.12 或更新版本，然后重新打开。"
  read -k 1 || true
  exit 1
fi
if [[ ! -x node_modules/ffmpeg-static/ffmpeg || ! -x node_modules/.bin/electron ]]; then
  npm ci --ignore-scripts=false
fi
exec npm start
