#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║   NEURON — Engineering Intelligence Platform  v2.0.0    ║"
echo "║   RAG · Agent · Eval · Pipeline · Local LLM             ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# Install backend deps
echo "→ Installing Python dependencies…"
pip3 install fastapi uvicorn httpx python-multipart --quiet --break-system-packages 2>/dev/null || \
  pip install fastapi uvicorn httpx python-multipart --quiet 2>/dev/null || true

# Install & build frontend
echo "→ Building React/TypeScript frontend…"
cd "$DIR/frontend"
npm install --silent
node build.js

# Start backend
echo "→ Starting FastAPI backend on http://localhost:8000"
cd "$DIR/backend"
uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!

# Wait for backend
sleep 1.5
echo "→ Starting frontend server on http://localhost:3000"
cd "$DIR/frontend/public"
python3 -m http.server 3000 &
FRONTEND_PID=$!

echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║  🚀 Neuron is running!                                   ║"
echo "║                                                          ║"
echo "║  UI   → http://localhost:3000                            ║"
echo "║  API  → http://localhost:8000                            ║"
echo "║  Docs → http://localhost:8000/docs                       ║"
echo "║  WS   → ws://localhost:8000/ws                           ║"
echo "║                                                          ║"
echo "║  Press Ctrl+C to stop                                    ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo ''; echo 'Stopped.'" EXIT INT TERM
wait
