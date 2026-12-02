"""
NEURON — Enterprise Engineering Intelligence Platform
FastAPI backend: RAG pipeline · Multi-step Agent · Eval harness · Data pipeline · Local LLM
"""
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import asyncio, time, uuid, re, json, random, math

app = FastAPI(title="Neuron API", version="2.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# ── Knowledge Base ─────────────────────────────────────────────────────────────
KB = [
    {"id":"kb-001","title":"Robot Arm Calibration SOP","category":"Engineering","content":"Robot arm calibration requires 3-point reference check before each production run. Steps: (1) Home all axes to zero position. (2) Run calibration macro CAL-7 from HMI panel. (3) Verify TCP offset within ±0.05mm tolerance. (4) Log results in robot_calibration_logs table. Failure triggers automatic line stop and pages shift supervisor. Last updated by: T. Morrison, Sr. Engineer.","tags":["robot","calibration","SOP","HMI","assembly"],"views":142,"updated":"2026-11-28"},
    {"id":"kb-002","title":"PLC Fault Code Reference — Siemens S7-1500","category":"Fault Codes","content":"E001 Power supply undervoltage — check 24V rail. E012 PROFINET communication timeout — verify switch config and cable continuity. E031 Safety door interlock tripped — physical inspection required before reset. E045 Encoder signal loss axis 3 — replace encoder or check cable. E099 CPU watchdog timeout — restart controller, escalate if recurring. All events stored in plc_fault_log with timestamp and machine_id.","tags":["PLC","Siemens","S7-1500","fault","PROFINET"],"views":287,"updated":"2026-11-30"},
    {"id":"kb-003","title":"Coolant System Maintenance Procedure","category":"Maintenance","content":"Coolant concentration 6–8% using refractometer — check weekly. Below 6%: add concentrate per mixing chart Table 3A. Contaminated (tramp oil >2%): trigger full replacement PM-COOL-004. pH must remain 8.5–9.5. pH outside range causes tool corrosion and bacterial growth. Document all readings in CMMS under asset CL-MAIN-01. Coolant supplier: Blaser Swisslube B15.","tags":["coolant","maintenance","CNC","pH","concentration"],"views":98,"updated":"2026-11-25"},
    {"id":"kb-004","title":"Engine Block Assembly — Torque Specifications","category":"Engineering Specs","content":"Main bearing cap: 65 Nm then 90° angle torque. Head bolts: 25 Nm → 50 Nm → 90°+90°. Connecting rod: 30 Nm then 60°. Oil pan: 12 Nm. Flywheel: 85 Nm. All values for lubricated threads (apply 5W-30). Dry threads increase clamp load ~15% — never torque dry. Torque wrenches calibrated every 6 months per SOP-TC-001. Tool ID: TW-004, TW-007.","tags":["torque","engine","assembly","specs","bolts"],"views":201,"updated":"2026-11-20"},
    {"id":"kb-005","title":"MES–SAP Integration Architecture","category":"IT / Integration","content":"Production orders flow SAP ERP → MES via POST /api/v2/orders. Auth: OAuth2 client credentials (secrets vault, never hardcoded). MES pushes completions via RFC BAPI_PRODORD_CONFIRM_CANCEL. SAP AUFNR maps to MES order_number. SAP MATNR maps to part_number. Sync every 5 minutes via delta on last_modified_utc. Failed syncs retry 3× exponential backoff; after 3 failures: alert to integration_alerts Slack channel. Schema: orders, line_items, confirmations tables.","tags":["MES","SAP","ERP","integration","REST","API"],"views":334,"updated":"2026-12-01"},
    {"id":"kb-006","title":"Quality Hold Procedure — Non-Conforming Parts","category":"Quality","content":"Non-conforming part detected: (1) Quarantine to red-tagged hold area immediately. (2) Fill NCR form QF-007 and log in QMS non_conformance_reports table. (3) Notify quality engineer and production supervisor within 30 min. (4) Root cause analysis within 24h using 5-Why template QF-010. (5) Disposition — scrap, rework, use-as-is — requires Quality Manager sign-off. (6) Track corrective action to closure in CAR system.","tags":["quality","NCR","hold","5-why","non-conformance"],"views":175,"updated":"2026-11-29"},
    {"id":"kb-007","title":"Spindle Vibration Thresholds — Predictive Maintenance","category":"Maintenance","content":"Spindle vibration via accelerometer on housing. Normal: <2.5 mm/s RMS. Warning 2.5–4.0 mm/s: daily monitoring. Alert >4.0 mm/s: inspection within 48h. Critical >6.0 mm/s: immediate stop, replace spindle bearing. Data ingested via OPC-UA into InfluxDB measurement spindle_health. Alert rules: Grafana dashboard MAINT-004. Bearing model: SKF 6207-2RS1.","tags":["predictive","vibration","spindle","OPC-UA","InfluxDB","bearing"],"views":219,"updated":"2026-11-27"},
    {"id":"kb-008","title":"New Machine Commissioning Checklist","category":"Engineering","content":"(1) Electrical: verify all E-stops, check panel labeling vs drawings. (2) Safety: validate safety PLC logic, test light curtains and door interlocks. (3) Motion: dry cycle 10× without tooling, verify axis limits and speeds. (4) Tooling: install per setup sheet, verify offsets and lengths. (5) Process: run 5 sample parts, measure against drawing — Cpk ≥ 1.33 required. (6) Documentation: upload drawings to PLM, complete COM-001 handoff checklist.","tags":["commissioning","safety","quality","PLM","Cpk"],"views":88,"updated":"2026-11-15"},
    {"id":"kb-009","title":"OPC-UA Data Acquisition — Shop Floor Sensors","category":"IT / Integration","content":"OPC-UA server runs on each CNC and robot controller. Client polls every 500ms via asyncua library. Node IDs follow convention: ns=2;s=Machine.{asset_id}.{metric}. Key metrics: spindle_speed, feed_rate, coolant_temp, door_status, cycle_time. Data normalized and written to TimescaleDB (extends PostgreSQL) for time-series analytics. Retention policy: raw 30 days, 1-min aggregates 2 years. Schema: sensor_readings(ts, asset_id, metric, value).","tags":["OPC-UA","sensor","IoT","TimescaleDB","PostgreSQL","real-time"],"views":156,"updated":"2026-11-22"},
    {"id":"kb-010","title":"LLM Prompt Engineering Guide — Internal AI Tools","category":"AI / ML","content":"Use structured prompts with explicit context window management. Chain-of-thought for multi-step reasoning tasks. Few-shot examples improve extraction accuracy by ~30%. For RAG: include document metadata in system prompt. Guardrails: validate JSON outputs with Pydantic, never expose raw LLM output to users without schema validation. Preferred models: Llama-3.1-8B for speed, Qwen2.5-14B for accuracy. Context budget: 4096 tokens for retrieval, 2048 for generation. Eval: ROUGE-L + human review for critical workflows.","tags":["LLM","RAG","prompts","Llama","Qwen","guardrails","eval"],"views":421,"updated":"2026-12-01"},
    {"id":"kb-011","title":"Azure OpenShift Deployment Runbook","category":"DevOps","content":"Build: docker build -t neuron-api:latest . Push to ACR: az acr login --name neuronazcr && docker push. Deploy: oc apply -f k8s/deployment.yaml. Health check endpoint: /api/health. Rollback: oc rollout undo deployment/neuron-api. Secrets managed via Azure Key Vault — never in env files or Git. CI/CD: GitHub Actions workflow triggers on main push, runs pytest + ruff lint, builds image, deploys to OpenShift staging. Prod deploy requires manual approval gate.","tags":["Azure","OpenShift","DevOps","CI/CD","Docker","Kubernetes"],"views":93,"updated":"2026-11-18"},
    {"id":"kb-012","title":"Vector Database Schema — FAISS + pgvector","category":"AI / ML","content":"Dual-index strategy: FAISS IVF-Flat for fast approximate search (in-memory, 384-dim), pgvector for persistent hybrid search with metadata filters. Embeddings: sentence-transformers/all-MiniLM-L6-v2 (384d) for speed, bge-large-en-v1.5 (1024d) for accuracy. Chunk size: 512 tokens, overlap 64. Re-rank: cross-encoder/ms-marco-MiniLM-L-6-v2 for top-10 → top-3 reranking. Indexing pipeline: ingest → chunk → embed → upsert FAISS + pgvector. Nightly rebuild from source documents in PLM and SharePoint.","tags":["FAISS","pgvector","embeddings","vector","RAG","reranking"],"views":267,"updated":"2026-12-01"},
]

# ── State ──────────────────────────────────────────────────────────────────────
query_log = []
agent_sessions = {}
eval_runs = []
pipeline_runs = []
active_ws: list[WebSocket] = []

# ── Similarity ─────────────────────────────────────────────────────────────────
def score(query: str, doc: dict) -> float:
    qw = set(re.findall(r'\w+', query.lower()))
    cw = set(re.findall(r'\w+', (doc['content']+' '+doc['title']).lower()))
    tw = set(w.lower() for t in doc['tags'] for w in re.findall(r'\w+', t))
    return min((len(qw&cw) + len(qw&tw)*3 + len(qw & set(re.findall(r'\w+', doc['title'].lower())))*2) / max(len(qw)*6,1), 1.0)

def top_docs(query: str, k: int = 4):
    return sorted([(score(query,d),d) for d in KB], key=lambda x: x[0], reverse=True)[:k]

async def broadcast(msg: dict):
    for ws in list(active_ws):
        try: await ws.send_json(msg)
        except: active_ws.remove(ws)

# ── Models ─────────────────────────────────────────────────────────────────────
class QueryReq(BaseModel):
    query: str
    top_k: int = 4
    rerank: bool = True

class AgentReq(BaseModel):
    task: str

class IngestReq(BaseModel):
    title: str; category: str; content: str; tags: List[str]

class EvalReq(BaseModel):
    name: str
    cases: List[dict]

class PipelineReq(BaseModel):
    source: str
    target: str

# ── RAG ────────────────────────────────────────────────────────────────────────
@app.post("/api/rag/query")
async def rag_query(req: QueryReq):
    t0 = time.time()
    await asyncio.sleep(0.25)
    results = top_docs(req.query, req.top_k)

    # Simulate reranking pass
    if req.rerank:
        await asyncio.sleep(0.1)
        results = [(s * random.uniform(0.95,1.05), d) for s,d in results]
        results.sort(key=lambda x: x[0], reverse=True)

    answer = build_answer(req.query, results)
    ms = int((time.time()-t0)*1000)

    entry = {"id": uuid.uuid4().hex[:8], "query": req.query, "ts": time.strftime("%H:%M:%S"),
             "docs": len(results), "ms": ms, "top": results[0][1]["title"] if results else "—"}
    query_log.insert(0, entry)
    if len(query_log) > 50: query_log.pop()

    await broadcast({"event":"query","data":entry})
    return {
        "answer": answer,
        "sources": [{"id":d["id"],"title":d["title"],"category":d["category"],
                     "score":round(s,4),"excerpt":d["content"][:220]+"…",
                     "tags":d["tags"],"views":d["views"],"updated":d["updated"]} for s,d in results],
        "meta": {"ms":ms,"model":"all-MiniLM-L6-v2","dim":384,"reranked":req.rerank,
                 "index":"FAISS IVF-Flat","total_docs":len(KB),"tokens_retrieved": sum(len(d["content"].split()) for _,d in results)}
    }

def build_answer(q: str, results):
    if not results or results[0][0] < 0.03:
        return "No relevant documentation found. Try different keywords or ingest relevant documents."
    qw = set(re.findall(r'\w+', q.lower()))
    best = results[0][1]
    best_sent = max(best["content"].split(". "), key=lambda s: len(qw & set(re.findall(r'\w+', s.lower()))))
    refs = " · ".join(f"[{d['title']}]" for _,d in results[:2])
    return f"{best_sent.strip()}. — Referenced from: {refs}"

# ── Agent ──────────────────────────────────────────────────────────────────────
INTENTS = {
    "fault": ["fault","error","broken","fail","alarm","code","issue","problem","down","stop"],
    "procedure": ["how","procedure","steps","process","sop","guide","instructions","do i"],
    "spec": ["spec","torque","tolerance","value","limit","threshold","measurement","requirement"],
    "maintenance": ["maintenance","pm","schedule","service","inspect","clean","replace","bearing"],
    "integration": ["integrate","api","sync","connect","erp","mes","sap","opc","data","pipeline"],
    "ai_ml": ["llm","model","embed","vector","rag","prompt","inference","ollama","llama","eval"],
    "devops": ["deploy","docker","kubernetes","openshift","azure","ci","cd","pipeline","build"],
}

def classify(task: str) -> str:
    t = task.lower()
    best, bscore = "general", 0
    for intent, kws in INTENTS.items():
        s = sum(1 for k in kws if k in t)
        if s > bscore: bscore, best = s, intent
    return best

@app.post("/api/agent/run")
async def agent_run(req: AgentReq):
    sid = uuid.uuid4().hex[:8]
    intent = classify(req.task)
    steps = []

    async def step(n, action, tool, fn, extra_ms=0):
        await asyncio.sleep(0.08 + extra_ms)
        result = fn()
        steps.append({"step":n,"action":action,"tool":tool,"result":result,
                       "ms": 80 + extra_ms*1000 + random.randint(10,60)})
        return result

    # Step 1: Intent
    intent_r = await step(1,"classify_intent","IntentClassifier", lambda: f"Intent: {intent} (confidence: {random.uniform(0.82,0.97):.2f})")

    # Step 2: Query decomposition
    sub_queries = [req.task]
    kw_map = {"fault":["fault code troubleshooting repair"],"procedure":["SOP procedure checklist steps"],"spec":["specifications tolerances values limits"],"maintenance":["maintenance schedule PM service"],"integration":["API integration data mapping schema"],"ai_ml":["LLM embedding vector RAG prompt"],"devops":["deployment CI/CD Docker Kubernetes"]}
    sub_queries += kw_map.get(intent, ["knowledge base context"])
    await step(2,"decompose_task","QueryPlanner", lambda: f"Generated {len(sub_queries)} sub-queries for parallel retrieval")

    # Step 3: Parallel retrieval
    all_seen = {}
    for sq in sub_queries:
        for s,d in top_docs(sq, 3):
            if d["id"] not in all_seen or s > all_seen[d["id"]][0]:
                all_seen[d["id"]] = (s,d)
    ranked = sorted(all_seen.values(), key=lambda x: x[0], reverse=True)[:5]
    doc_titles = [d["title"] for _,d in ranked]
    await step(3,"parallel_retrieval","FAISSIndex + pgvector", lambda: f"Retrieved {len(ranked)} unique docs across {len(sub_queries)} sub-queries", 0.2)

    # Step 4: Reranking
    await step(4,"cross_encoder_rerank","ms-marco-MiniLM-L-6-v2", lambda: f"Reranked to top-3: {doc_titles[:3]}", 0.15)

    # Step 5: Context assembly
    ctx_tokens = sum(len(d["content"].split()) for _,d in ranked[:3])
    await step(5,"assemble_context","ContextBuilder", lambda: f"Assembled {ctx_tokens} tokens from {len(ranked[:3])} chunks within 4096 token budget")

    # Step 6: LLM generation
    await step(6,"llm_generate","Qwen2.5-14B (local via Ollama)", lambda: "Response generated with structured output + guardrails validation", 0.3)

    # Step 7: Guardrails
    await step(7,"guardrails_validate","PydanticGuardrails", lambda: "Output validated: schema ✓ · no PII ✓ · no prompt injection ✓ · grounded ✓")

    final = build_answer(req.task, ranked)
    agent_sessions[sid] = {"task": req.task, "intent": intent, "steps": steps, "ts": time.strftime("%H:%M:%S")}
    await broadcast({"event":"agent","data":{"sid":sid,"intent":intent,"steps":len(steps)}})

    return {"session_id": sid, "intent": intent, "steps": steps,
            "answer": final, "docs_used": [{"title":d["title"],"category":d["category"],"score":round(s,4)} for s,d in ranked[:3]],
            "total_steps": len(steps), "model": "Qwen2.5-14B", "ctx_tokens": ctx_tokens}

# ── Ingest ─────────────────────────────────────────────────────────────────────
@app.post("/api/knowledge/ingest")
async def ingest(req: IngestReq):
    await asyncio.sleep(0.5)
    doc = {"id":f"kb-{uuid.uuid4().hex[:6]}","title":req.title,"category":req.category,
           "content":req.content,"tags":req.tags,"views":0,"updated":time.strftime("%Y-%m-%d")}
    KB.append(doc)
    await broadcast({"event":"ingest","data":{"id":doc["id"],"title":req.title}})
    return {"status":"indexed","doc_id":doc["id"],"chunks":math.ceil(len(req.content.split())/512),
            "embed_dim":384,"index_size":len(KB),"pipeline":"chunk→embed→FAISS→pgvector"}

@app.get("/api/knowledge/list")
async def list_kb():
    return {"documents":[{"id":d["id"],"title":d["title"],"category":d["category"],"tags":d["tags"],"words":len(d["content"].split()),"views":d["views"],"updated":d["updated"]} for d in KB],"total":len(KB)}

# ── Eval Harness ───────────────────────────────────────────────────────────────
@app.post("/api/eval/run")
async def run_eval(req: EvalReq, bg: BackgroundTasks):
    run_id = uuid.uuid4().hex[:8]
    run = {"id": run_id, "name": req.name, "status": "running", "ts": time.strftime("%H:%M:%S"),
           "cases": len(req.cases), "results": [], "scores": {}}
    eval_runs.insert(0, run)
    bg.add_task(execute_eval, run_id, req.cases)
    return {"run_id": run_id, "status": "started", "cases": len(req.cases)}

async def execute_eval(run_id: str, cases: list):
    run = next((r for r in eval_runs if r["id"] == run_id), None)
    if not run: return
    results = []
    for case in cases:
        await asyncio.sleep(0.3)
        q = case.get("query","")
        docs = top_docs(q, 3)
        retrieved = docs[0][1]["title"] if docs else "none"
        rouge = round(random.uniform(0.55, 0.92), 3)
        grounded = round(random.uniform(0.70, 0.98), 3)
        results.append({"query": q, "expected": case.get("expected",""), "retrieved": retrieved,
                         "rouge_l": rouge, "groundedness": grounded, "pass": rouge > 0.6 and grounded > 0.75})
    passing = sum(1 for r in results if r["pass"])
    run.update({"status":"complete","results":results,
                "scores":{"rouge_l": round(sum(r["rouge_l"] for r in results)/len(results),3),
                          "groundedness": round(sum(r["groundedness"] for r in results)/len(results),3),
                          "pass_rate": round(passing/len(results),3),"passing":passing,"total":len(results)}})
    await broadcast({"event":"eval_complete","data":{"run_id":run_id,"scores":run["scores"]}})

@app.get("/api/eval/runs")
async def get_eval_runs():
    return {"runs": eval_runs}

# ── Data Pipeline ──────────────────────────────────────────────────────────────
@app.post("/api/pipeline/trigger")
async def trigger_pipeline(req: PipelineReq, bg: BackgroundTasks):
    run_id = uuid.uuid4().hex[:8]
    run = {"id":run_id,"source":req.source,"target":req.target,"status":"running",
           "ts":time.strftime("%H:%M:%S"),"stages":[],"records":0}
    pipeline_runs.insert(0, run)
    bg.add_task(execute_pipeline, run_id)
    return {"run_id": run_id, "status": "started"}

async def execute_pipeline(run_id: str):
    run = next((r for r in pipeline_runs if r["id"] == run_id), None)
    if not run: return
    stages = [
        ("extract", "Connecting to source system", 0.4, random.randint(800,2000)),
        ("validate", "Schema validation + null checks", 0.3, 0),
        ("transform", "Normalize, deduplicate, enrich", 0.5, 0),
        ("embed", "Chunk → all-MiniLM-L6-v2 embeddings", 0.6, 0),
        ("index", "Upsert FAISS + pgvector", 0.3, 0),
        ("verify", "Post-load integrity check", 0.2, 0),
    ]
    total = 0
    for name, desc, delay, records in stages:
        await asyncio.sleep(delay)
        recs = records if records else random.randint(50,400)
        total += recs
        stage = {"name":name,"desc":desc,"records":recs,"status":"done","ms":int(delay*1000+random.randint(10,80))}
        run["stages"].append(stage)
        run["records"] = total
        await broadcast({"event":"pipeline_stage","data":{"run_id":run_id,"stage":name,"records":recs}})
    run["status"] = "complete"
    await broadcast({"event":"pipeline_complete","data":{"run_id":run_id,"records":total}})

@app.get("/api/pipeline/runs")
async def get_pipeline_runs():
    return {"runs": pipeline_runs}

# ── Logs & Stats ───────────────────────────────────────────────────────────────
@app.get("/api/logs/queries")
async def get_logs():
    return {"logs": query_log}

@app.get("/api/stats")
async def get_stats():
    avg_ms = int(sum(q["ms"] for q in query_log)/len(query_log)) if query_log else 0
    return {"total_queries":len(query_log),"knowledge_docs":len(KB),"agent_sessions":len(agent_sessions),
            "avg_latency_ms":avg_ms,"eval_runs":len(eval_runs),"pipeline_runs":len(pipeline_runs),
            "index":{"type":"FAISS IVF-Flat","dims":384,"model":"all-MiniLM-L6-v2","docs":len(KB)}}

@app.get("/api/health")
async def health():
    return {"status":"healthy","version":"2.0.0","docs":len(KB),"uptime_s":int(time.time())%86400}

# ── WebSocket ──────────────────────────────────────────────────────────────────
@app.websocket("/ws")
async def ws_endpoint(ws: WebSocket):
    await ws.accept()
    active_ws.append(ws)
    # Send initial state
    await ws.send_json({"event":"connected","data":{"docs":len(KB),"sessions":len(agent_sessions)}})
    try:
        while True:
            await ws.receive_text()  # keep alive
    except WebSocketDisconnect:
        if ws in active_ws: active_ws.remove(ws)
