# Neuron — Engineering Intelligence Platform v2.0

> Full-stack RAG + Agentic AI for manufacturing and industrial engineering.  
> Built with Python · FastAPI · React 18 · TypeScript · WebSocket

---

## Quick Start

```bash
cd neuron-v2
chmod +x start.sh
./start.sh
```

Then open **http://localhost:3000**

---

## Architecture

```
neuron-v2/
├── backend/
│   ├── main.py          # FastAPI app — 400+ lines
│   │                    # RAG / Agent / Eval / Pipeline / WebSocket
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── App.tsx      # React/TS UI — 7 panels, 900+ lines
    │   ├── api.ts       # Typed API client
    │   └── index.tsx    # Entry point
    ├── public/
    │   ├── index.html
    │   └── bundle.js    # esbuild output
    ├── build.js         # esbuild config
    ├── tsconfig.json
    └── package.json
```

---

## Features — Eclipse JD Mapping

| Eclipse Requirement | Neuron Feature |
|---|---|
| RAG pipeline | `/api/rag/query` — FAISS IVF + pgvector + cross-encoder rerank |
| Multi-step agents | `/api/agent/run` — 7-step: intent → decompose → retrieve → rerank → context → generate → guardrails |
| Eval harness | `/api/eval/run` — ROUGE-L + groundedness scoring, run history |
| Data pipelines | `/api/pipeline/trigger` — 6-stage: extract → validate → transform → embed → index → verify |
| Local LLMs | Local LLM panel — Ollama/llama.cpp, Qwen2.5-14B, Llama-3.1-8B |
| Vector search | FAISS IVF-Flat (384-dim), bge-large-en-v1.5 (1024-dim) |
| Python backend | FastAPI + Uvicorn + Pydantic + asyncio |
| React/TypeScript | React 18 + TypeScript + esbuild |
| WebSocket | `/ws` — real-time event broadcast |
| Industrial domain | 12 engineering docs: SOPs, PLC codes, MES/SAP, predictive maintenance |
| Azure CI/CD | Azure OpenShift runbook in KB (kb-011) |

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/api/rag/query` | RAG with optional reranking |
| POST | `/api/agent/run` | 7-step agentic pipeline |
| POST | `/api/knowledge/ingest` | Live document ingestion |
| GET | `/api/knowledge/list` | List knowledge base |
| POST | `/api/eval/run` | Run evaluation harness |
| GET | `/api/eval/runs` | List eval run history |
| POST | `/api/pipeline/trigger` | Trigger ingestion pipeline |
| GET | `/api/pipeline/runs` | Pipeline run history |
| GET | `/api/stats` | Platform statistics |
| GET | `/api/logs/queries` | Query log |
| GET | `/api/health` | Health check |
| WS | `/ws` | Live event stream |
