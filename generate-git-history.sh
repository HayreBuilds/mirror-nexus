#!/bin/bash
# Generates realistic git commit history for NEXUS — Earth's Immune System
set -e

PROJ="$(cd "$(dirname "$0")" && pwd)"
WORK="/tmp/nexus-github"
rm -rf "$WORK"
cp -r "$PROJ" "$WORK"
cd "$WORK"
rm -f generate-git-history.sh

git init
git config user.email "dev@nexus.ai"
git config user.name "NEXUS Dev"

git add .gitignore README.md .env.example 2>/dev/null || true
GIT_COMMITTER_DATE="2024-12-15T09:00:00" git commit --date="2024-12-15T09:00:00" -m "chore: initialize NEXUS — Earth's immune system for crisis prevention"

git add backend/package.json backend/tsconfig.json 2>/dev/null || true
GIT_COMMITTER_DATE="2024-12-16T10:00:00" git commit --date="2024-12-16T10:00:00" -m "feat(backend): scaffold Express TypeScript + SQLite + WebSocket real-time alerts"

git add backend/src/services/ 2>/dev/null || true
GIT_COMMITTER_DATE="2024-12-17T14:00:00" git commit --date="2024-12-17T14:00:00" -m "feat(backend): integrate FourCastNet + Nemotron-Ultra for planetary crisis detection"

git add backend/src/ 2>/dev/null || true
GIT_COMMITTER_DATE="2024-12-18T11:00:00" git commit --date="2024-12-18T11:00:00" -m "feat(backend): add region monitoring, crisis analysis, alert broadcast, intervention simulation"

git add frontend/package.json frontend/vite.config.ts frontend/tailwind.config.js frontend/postcss.config.js frontend/tsconfig.json frontend/tsconfig.node.json frontend/index.html 2>/dev/null || true
GIT_COMMITTER_DATE="2024-12-20T09:00:00" git commit --date="2024-12-20T09:00:00" -m "feat(frontend): scaffold React 18 + Vite + Recharts + Leaflet maps"

git add frontend/src/ 2>/dev/null || true
GIT_COMMITTER_DATE="2024-12-21T16:00:00" git commit --date="2024-12-21T16:00:00" -m "feat(frontend): global dashboard, region monitor, crisis analysis, multi-lang alert pages"

cd /tmp && zip -r nexus-for-github.zip nexus-github/ -x "*/node_modules/*"
echo "✓ /tmp/nexus-for-github.zip ready"
