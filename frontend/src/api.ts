const BASE = 'http://localhost:8000';

export interface Source {
  id: string; title: string; category: string; score: number;
  excerpt: string; tags: string[]; views: number; updated: string;
}
export interface RAGMeta {
  ms: number; model: string; dim: number; reranked: boolean;
  index: string; total_docs: number; tokens_retrieved: number;
}
export interface RAGResult {
  answer: string; sources: Source[]; meta: RAGMeta;
}
export interface AgentStep {
  step: number; action: string; tool: string; result: string; ms: number;
}
export interface AgentResult {
  session_id: string; intent: string; steps: AgentStep[];
  answer: string; docs_used: {title:string;category:string;score:number}[];
  total_steps: number; model: string; ctx_tokens: number;
}
export interface KnowledgeDoc {
  id: string; title: string; category: string; tags: string[];
  words: number; views: number; updated: string;
}
export interface QueryLog {
  id: string; query: string; ts: string; docs: number; ms: number; top: string;
}
export interface Stats {
  total_queries: number; knowledge_docs: number; agent_sessions: number;
  avg_latency_ms: number; eval_runs: number; pipeline_runs: number;
  index: { type: string; dims: number; model: string; docs: number };
}
export interface EvalCase { query: string; expected: string; }
export interface EvalResult {
  query: string; expected: string; retrieved: string;
  rouge_l: number; groundedness: number; pass: boolean;
}
export interface EvalRun {
  id: string; name: string; status: string; ts: string;
  cases: number; results: EvalResult[];
  scores: { rouge_l: number; groundedness: number; pass_rate: number; passing: number; total: number };
}
export interface PipelineStage {
  name: string; desc: string; records: number; status: string; ms: number;
}
export interface PipelineRun {
  id: string; source: string; target: string; status: string;
  ts: string; stages: PipelineStage[]; records: number;
}

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const r = await fetch(BASE + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
  return r.json();
}

export const api = {
  ragQuery: (query: string, top_k=4, rerank=true) =>
    req<RAGResult>('POST', '/api/rag/query', { query, top_k, rerank }),
  agentRun: (task: string) =>
    req<AgentResult>('POST', '/api/agent/run', { task }),
  listKnowledge: () =>
    req<{ documents: KnowledgeDoc[]; total: number }>('GET', '/api/knowledge/list'),
  ingestDoc: (title: string, category: string, content: string, tags: string[]) =>
    req<{ status: string; doc_id: string; chunks: number; index_size: number }>
      ('POST', '/api/knowledge/ingest', { title, category, content, tags }),
  getStats: () => req<Stats>('GET', '/api/stats'),
  getLogs: () => req<{ logs: QueryLog[] }>('GET', '/api/logs/queries'),
  runEval: (name: string, cases: EvalCase[]) =>
    req<{ run_id: string; status: string }>('POST', '/api/eval/run', { name, cases }),
  getEvalRuns: () => req<{ runs: EvalRun[] }>('GET', '/api/eval/runs'),
  triggerPipeline: (source: string, target: string) =>
    req<{ run_id: string; status: string }>('POST', '/api/pipeline/trigger', { source, target }),
  getPipelineRuns: () => req<{ runs: PipelineRun[] }>('GET', '/api/pipeline/runs'),
  health: () => req<{ status: string; version: string; docs: number }>('GET', '/api/health'),
};
