import React, { useState, useEffect, useRef, useCallback } from 'react';
import { api, RAGResult, AgentResult, KnowledgeDoc, QueryLog, Stats, EvalRun, PipelineRun, EvalCase } from './api';

// ─── Tokens ──────────────────────────────────────────────────────────────────
const C = {
  bg0: '#09090b', bg1: '#111113', bg2: '#18181b', bg3: '#27272a',
  border: '#3f3f46', borderFaint: '#27272a',
  text: '#fafafa', textMuted: '#a1a1aa', textDim: '#71717a',
  accent: '#6366f1', accentBright: '#818cf8', accentDim: '#3730a3',
  green: '#22c55e', greenDim: '#14532d', greenText: '#86efac',
  red: '#ef4444', redDim: '#7f1d1d', redText: '#fca5a5',
  amber: '#f59e0b', amberDim: '#451a03', amberText: '#fcd34d',
  blue: '#3b82f6', blueDim: '#1e3a5f', blueText: '#93c5fd',
  purple: '#a855f7', purpleDim: '#3b0764', purpleText: '#d8b4fe',
  mono: "'JetBrains Mono', monospace",
};

const css = (s: TemplateStringsArray, ...v: unknown[]) => s.raw.reduce((a,b,i) => a + (v[i-1] ?? '') + b);

// ─── Global styles ────────────────────────────────────────────────────────────
const STYLES = css`
  .shell { display:flex; height:100vh; overflow:hidden; background:${C.bg0}; color:${C.text}; font-family:'Inter',sans-serif; }
  .sidebar { width:220px; min-width:220px; background:${C.bg1}; border-right:1px solid ${C.borderFaint}; display:flex; flex-direction:column; }
  .sidebar-logo { padding:20px 16px 12px; display:flex; align-items:center; gap:10px; border-bottom:1px solid ${C.borderFaint}; }
  .logo-mark { width:32px; height:32px; background:${C.accent}; border-radius:8px; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:14px; color:#fff; letter-spacing:-1px; }
  .logo-name { font-size:15px; font-weight:600; letter-spacing:-0.3px; }
  .logo-ver { font-size:10px; color:${C.textDim}; font-family:${C.mono}; }
  .nav { flex:1; padding:12px 8px; display:flex; flex-direction:column; gap:2px; overflow-y:auto; }
  .nav-section { font-size:9px; font-weight:600; letter-spacing:1.2px; text-transform:uppercase; color:${C.textDim}; padding:12px 8px 4px; }
  .nav-item { display:flex; align-items:center; gap:10px; padding:7px 10px; border-radius:6px; cursor:pointer; font-size:13px; color:${C.textMuted}; transition:all .15s; border:none; background:none; width:100%; text-align:left; }
  .nav-item:hover { background:${C.bg3}; color:${C.text}; }
  .nav-item.active { background:${C.accentDim}; color:${C.accentBright}; }
  .nav-item svg { flex-shrink:0; }
  .sidebar-footer { padding:12px 16px; border-top:1px solid ${C.borderFaint}; }
  .status-dot { width:8px; height:8px; border-radius:50%; background:${C.green}; display:inline-block; }
  .status-dot.offline { background:${C.red}; }
  .main { flex:1; display:flex; flex-direction:column; overflow:hidden; }
  .topbar { height:52px; border-bottom:1px solid ${C.borderFaint}; display:flex; align-items:center; justify-content:space-between; padding:0 24px; background:${C.bg1}; flex-shrink:0; }
  .topbar-left { display:flex; align-items:center; gap:12px; }
  .page-title { font-size:15px; font-weight:600; }
  .breadcrumb { font-size:12px; color:${C.textDim}; }
  .badge { font-size:10px; padding:2px 7px; border-radius:12px; font-weight:500; font-family:${C.mono}; }
  .badge-green { background:${C.greenDim}; color:${C.greenText}; }
  .badge-blue { background:${C.blueDim}; color:${C.blueText}; }
  .badge-purple { background:${C.purpleDim}; color:${C.purpleText}; }
  .badge-amber { background:${C.amberDim}; color:${C.amberText}; }
  .badge-red { background:${C.redDim}; color:${C.redText}; }
  .topbar-right { display:flex; align-items:center; gap:10px; }
  .model-chip { font-family:${C.mono}; font-size:10px; padding:4px 10px; border-radius:6px; border:1px solid ${C.border}; color:${C.textMuted}; background:${C.bg2}; }
  .content { flex:1; overflow:auto; padding:24px; }
  .stat-row { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; margin-bottom:20px; }
  .stat-card { background:${C.bg2}; border:1px solid ${C.borderFaint}; border-radius:10px; padding:16px 18px; }
  .stat-label { font-size:11px; color:${C.textDim}; text-transform:uppercase; letter-spacing:.8px; margin-bottom:6px; }
  .stat-val { font-size:28px; font-weight:700; font-family:${C.mono}; letter-spacing:-1px; }
  .stat-sub { font-size:11px; color:${C.textMuted}; margin-top:3px; }
  .panel { background:${C.bg2}; border:1px solid ${C.borderFaint}; border-radius:10px; overflow:hidden; }
  .panel-header { padding:14px 18px; border-bottom:1px solid ${C.borderFaint}; display:flex; align-items:center; justify-content:space-between; }
  .panel-title { font-size:13px; font-weight:600; display:flex; align-items:center; gap:8px; }
  .panel-body { padding:18px; }
  .input-row { display:flex; gap:8px; margin-bottom:14px; }
  .inp { flex:1; background:${C.bg3}; border:1px solid ${C.border}; border-radius:7px; padding:9px 13px; font-size:13px; color:${C.text}; font-family:'Inter',sans-serif; outline:none; transition:border .15s; }
  .inp:focus { border-color:${C.accent}; }
  .inp::placeholder { color:${C.textDim}; }
  .btn { padding:9px 16px; border-radius:7px; border:none; font-size:13px; font-weight:500; cursor:pointer; transition:all .15s; display:flex; align-items:center; gap:6px; white-space:nowrap; }
  .btn-primary { background:${C.accent}; color:#fff; }
  .btn-primary:hover { background:${C.accentBright}; }
  .btn-primary:disabled { opacity:.4; cursor:not-allowed; }
  .btn-ghost { background:transparent; color:${C.textMuted}; border:1px solid ${C.border}; }
  .btn-ghost:hover { background:${C.bg3}; color:${C.text}; }
  .btn-sm { padding:5px 11px; font-size:12px; }
  .answer-box { background:${C.bg3}; border:1px solid ${C.borderFaint}; border-radius:8px; padding:14px 16px; font-size:13px; line-height:1.6; color:${C.text}; margin-bottom:14px; min-height:60px; }
  .source-list { display:flex; flex-direction:column; gap:8px; }
  .source-card { background:${C.bg0}; border:1px solid ${C.borderFaint}; border-radius:8px; padding:12px 14px; }
  .source-top { display:flex; align-items:center; justify-content:space-between; margin-bottom:6px; }
  .source-title { font-size:12px; font-weight:600; }
  .source-excerpt { font-size:11px; color:${C.textMuted}; line-height:1.5; margin-bottom:8px; }
  .score-bar-wrap { height:4px; background:${C.bg3}; border-radius:2px; overflow:hidden; }
  .score-bar { height:100%; border-radius:2px; background:${C.accent}; transition:width .4s; }
  .tag-row { display:flex; flex-wrap:wrap; gap:4px; margin-top:6px; }
  .tag { font-size:10px; padding:2px 7px; border-radius:4px; background:${C.bg3}; color:${C.textDim}; font-family:${C.mono}; }
  .meta-row { display:flex; gap:16px; flex-wrap:wrap; padding:8px 0; border-top:1px solid ${C.borderFaint}; margin-top:8px; }
  .meta-item { font-size:11px; color:${C.textDim}; font-family:${C.mono}; }
  .meta-val { color:${C.accentBright}; }
  .steps-wrap { display:flex; flex-direction:column; gap:6px; }
  .step-row { display:flex; align-items:flex-start; gap:12px; padding:10px 12px; border-radius:7px; background:${C.bg3}; border:1px solid ${C.borderFaint}; transition:all .3s; }
  .step-row.active { border-color:${C.accent}; background:rgba(99,102,241,0.08); }
  .step-row.done { border-color:${C.greenDim}; }
  .step-num { width:20px; height:20px; border-radius:50%; background:${C.bg0}; border:1px solid ${C.border}; font-size:10px; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0; color:${C.textDim}; }
  .step-num.done { background:${C.green}; border-color:${C.green}; color:#fff; }
  .step-num.active { background:${C.accent}; border-color:${C.accent}; color:#fff; }
  .step-body { flex:1; min-width:0; }
  .step-action { font-size:12px; font-weight:600; margin-bottom:2px; }
  .step-tool { font-size:10px; color:${C.accentBright}; font-family:${C.mono}; }
  .step-result { font-size:11px; color:${C.textMuted}; margin-top:3px; }
  .step-ms { font-size:10px; color:${C.textDim}; font-family:${C.mono}; }
  .log-table { width:100%; border-collapse:collapse; font-size:12px; }
  .log-table th { text-align:left; padding:8px 12px; font-size:10px; text-transform:uppercase; letter-spacing:.8px; color:${C.textDim}; border-bottom:1px solid ${C.borderFaint}; }
  .log-table td { padding:9px 12px; border-bottom:1px solid ${C.borderFaint}; color:${C.textMuted}; font-family:${C.mono}; }
  .log-table tr:last-child td { border-bottom:none; }
  .log-table tr:hover td { background:${C.bg3}; }
  .kb-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:10px; }
  .kb-card { background:${C.bg0}; border:1px solid ${C.borderFaint}; border-radius:8px; padding:12px 14px; }
  .kb-title { font-size:12px; font-weight:600; margin-bottom:4px; }
  .kb-cat { font-size:10px; color:${C.textDim}; margin-bottom:8px; font-family:${C.mono}; }
  .kb-stats { display:flex; gap:12px; }
  .kb-stat { font-size:10px; color:${C.textDim}; }
  .eval-case-row { display:flex; gap:8px; margin-bottom:8px; align-items:flex-start; }
  .eval-result-row { display:grid; grid-template-columns:2fr 1fr 1fr 1fr 60px; gap:8px; align-items:center; padding:8px 12px; border-bottom:1px solid ${C.borderFaint}; font-size:12px; }
  .eval-result-row:last-child { border-bottom:none; }
  .progress-ring-wrap { position:relative; display:inline-flex; align-items:center; justify-content:center; }
  .score-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; margin-bottom:16px; }
  .score-tile { background:${C.bg0}; border:1px solid ${C.borderFaint}; border-radius:8px; padding:14px; text-align:center; }
  .score-big { font-size:24px; font-weight:700; font-family:${C.mono}; }
  .score-label { font-size:10px; color:${C.textDim}; text-transform:uppercase; letter-spacing:.8px; margin-top:3px; }
  .pipeline-stages { display:flex; flex-direction:column; gap:6px; }
  .stage-row { display:flex; align-items:center; gap:12px; padding:9px 12px; border-radius:7px; background:${C.bg3}; border:1px solid ${C.borderFaint}; }
  .stage-icon { width:28px; height:28px; border-radius:6px; display:flex; align-items:center; justify-content:center; font-size:14px; flex-shrink:0; }
  .stage-name { font-size:12px; font-weight:600; }
  .stage-desc { font-size:11px; color:${C.textMuted}; }
  .stage-recs { font-size:11px; font-family:${C.mono}; color:${C.accentBright}; margin-left:auto; }
  .live-dot { width:8px; height:8px; border-radius:50%; background:${C.green}; animation:pulse 1.5s infinite; }
  @keyframes pulse { 0%,100%{opacity:1}50%{opacity:.3} }
  .spinner { width:14px; height:14px; border:2px solid ${C.border}; border-top-color:${C.accent}; border-radius:50%; animation:spin .7s linear infinite; display:inline-block; }
  @keyframes spin { to{transform:rotate(360deg)} }
  .two-col { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
  .three-col { display:grid; grid-template-columns:1fr 1fr 1fr; gap:16px; }
  .vis-wrap { position:relative; height:120px; overflow:hidden; border-radius:8px; background:${C.bg0}; border:1px solid ${C.borderFaint}; margin-bottom:14px; }
  .local-llm-grid { display:flex; flex-direction:column; gap:8px; }
  .llm-row { display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:${C.bg0}; border:1px solid ${C.borderFaint}; border-radius:8px; }
  .llm-name { font-size:13px; font-weight:600; }
  .llm-meta { font-size:11px; color:${C.textMuted}; font-family:${C.mono}; }
  .llm-status { font-size:11px; }
  .ws-log { height:140px; overflow-y:auto; background:${C.bg0}; border:1px solid ${C.borderFaint}; border-radius:8px; padding:10px 12px; font-family:${C.mono}; font-size:11px; display:flex; flex-direction:column; gap:3px; }
  .ws-line { color:${C.textMuted}; }
  .ws-line.ev-query { color:${C.blueText}; }
  .ws-line.ev-agent { color:${C.purpleText}; }
  .ws-line.ev-ingest { color:${C.greenText}; }
  .ws-line.ev-eval { color:${C.amberText}; }
  .ws-line.ev-pipeline { color:${C.accentBright}; }
  textarea.inp { resize:vertical; min-height:80px; }
  .empty-state { padding:40px; text-align:center; color:${C.textDim}; font-size:13px; }
  .toggle-row { display:flex; align-items:center; gap:8px; margin-bottom:12px; }
  .toggle { width:36px; height:20px; border-radius:10px; cursor:pointer; border:none; position:relative; transition:background .2s; }
  .toggle.on { background:${C.accent}; }
  .toggle.off { background:${C.bg3}; border:1px solid ${C.border}; }
  .toggle::after { content:''; position:absolute; top:2px; width:14px; height:14px; background:#fff; border-radius:50%; transition:left .2s; }
  .toggle.on::after { left:19px; }
  .toggle.off::after { left:3px; }
`;

function injectStyles() {
  const el = document.createElement('style');
  el.textContent = STYLES;
  document.head.appendChild(el);
}

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icon = ({ d, size=14, color='currentColor' }: { d:string; size?:number; color?:string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d}/>
  </svg>
);
const Icons = {
  rag: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  agent: 'M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18',
  knowledge: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20',
  eval: 'M9 11l3 3L22 4',
  pipeline: 'M22 12h-4l-3 9L9 3l-3 9H2',
  llm: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 6v6l4 2',
  logs: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  plus: 'M12 5v14M5 12h14',
  trash: 'M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  zap: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z',
  cpu: 'M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18',
  db: 'M12 2a10 3 0 1 1 0 6 10 3 0 0 1 0-6z M22 5c0 1.66-4.48 3-10 3S2 6.66 2 5M22 12c0 1.66-4.48 3-10 3S2 13.66 2 12M2 5v14c0 1.66 4.48 3 10 3s10-1.34 10-3V5',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmtMs = (ms: number) => ms < 1000 ? `${ms}ms` : `${(ms/1000).toFixed(2)}s`;
const pct = (v: number) => `${Math.round(v*100)}%`;
const scoreColor = (v: number) => v > 0.8 ? C.green : v > 0.6 ? C.amber : C.red;

function EmbeddingViz({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const tRef = useRef(0);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const W = canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    const H = canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    const pts = Array.from({length:120},(_,i)=>({
      x: (Math.random()*0.85+0.075)*W, y: (Math.random()*0.75+0.125)*H,
      r: Math.random()*1.5+0.8,
      hue: [260,210,140,30,0][Math.floor(Math.random()*5)],
      vx: (Math.random()-.5)*0.3, vy:(Math.random()-.5)*0.3,
      phase: Math.random()*Math.PI*2,
    }));
    function draw() {
      tRef.current += 0.016;
      ctx.clearRect(0,0,W,H);
      // Grid
      ctx.strokeStyle = 'rgba(63,63,70,0.4)';
      ctx.lineWidth=0.5;
      for(let x=0;x<W;x+=W/12){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
      for(let y=0;y<H;y+=H/6){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
      // Connections for top cluster
      const top = pts.slice(0,20);
      for(let i=0;i<top.length;i++) for(let j=i+1;j<top.length;j++) {
        const d = Math.hypot(top[i].x-top[j].x, top[i].y-top[j].y);
        if(d < W*0.15){
          ctx.strokeStyle=`rgba(99,102,241,${0.15*(1-d/(W*0.15))})`;
          ctx.lineWidth=0.7;
          ctx.beginPath();ctx.moveTo(top[i].x,top[i].y);ctx.lineTo(top[j].x,top[j].y);ctx.stroke();
        }
      }
      pts.forEach(p=>{
        if(active){p.x+=p.vx;p.y+=p.vy;}
        if(p.x<0||p.x>W) p.vx*=-1;
        if(p.y<0||p.y>H) p.vy*=-1;
        const alpha = active ? 0.5+0.4*Math.sin(tRef.current*2+p.phase) : 0.4;
        ctx.beginPath();
        ctx.arc(p.x,p.y,p.r*window.devicePixelRatio,0,Math.PI*2);
        ctx.fillStyle=`hsla(${p.hue},70%,60%,${alpha})`;
        ctx.fill();
      });
      rafRef.current = requestAnimationFrame(draw);
    }
    draw();
    return ()=>cancelAnimationFrame(rafRef.current);
  },[active]);
  return <canvas ref={canvasRef} style={{width:'100%',height:'100%',display:'block'}}/>;
}

// ─── RAG Panel ────────────────────────────────────────────────────────────────
function RAGPanel() {
  const [q, setQ] = useState('');
  const [topK, setTopK] = useState(4);
  const [rerank, setRerank] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RAGResult|null>(null);
  const [err, setErr] = useState('');
  const SUGGESTIONS = [
    'PLC fault code E031 safety interlock',
    'Robot arm calibration procedure',
    'Coolant concentration maintenance',
    'Engine block torque specs connecting rod',
    'SAP MES integration BAPI',
    'Spindle vibration predictive maintenance',
    'LLM prompt engineering guardrails',
    'Azure OpenShift deployment rollback',
  ];
  const run = async () => {
    if (!q.trim()) return;
    setLoading(true); setErr(''); setResult(null);
    try { setResult(await api.ragQuery(q, topK, rerank)); }
    catch(e) { setErr(String(e)); }
    finally { setLoading(false); }
  };
  return (
    <div>
      <div className="vis-wrap"><EmbeddingViz active={loading}/></div>
      <div className="input-row">
        <input className="inp" placeholder="Query the engineering knowledge base…" value={q}
          onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&run()}/>
        <select className="inp" style={{width:70,flex:'none'}} value={topK} onChange={e=>setTopK(+e.target.value)}>
          {[2,3,4,5,6].map(k=><option key={k} value={k}>top {k}</option>)}
        </select>
        <button className="btn btn-primary" onClick={run} disabled={loading||!q.trim()}>
          {loading ? <span className="spinner"/> : <Icon d={Icons.zap}/>} {loading?'Retrieving…':'Search'}
        </button>
      </div>
      <div className="toggle-row">
        <button className={`toggle ${rerank?'on':'off'}`} onClick={()=>setRerank(r=>!r)}/>
        <span style={{fontSize:12,color:C.textMuted}}>Cross-encoder reranking (ms-marco-MiniLM-L-6-v2)</span>
      </div>
      <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:14}}>
        {SUGGESTIONS.map(s=>(
          <button key={s} className="btn btn-ghost btn-sm" onClick={()=>{setQ(s);}}
            style={{fontSize:11,fontFamily:'inherit'}}>{s}</button>
        ))}
      </div>
      {err && <div style={{color:C.red,fontSize:12,marginBottom:12}}>{err}</div>}
      {result && (<>
        <div className="answer-box">{result.answer}</div>
        <div className="meta-row">
          <span className="meta-item">latency: <span className="meta-val">{fmtMs(result.meta.ms)}</span></span>
          <span className="meta-item">model: <span className="meta-val">{result.meta.model}</span></span>
          <span className="meta-item">dims: <span className="meta-val">{result.meta.dim}</span></span>
          <span className="meta-item">index: <span className="meta-val">{result.meta.index}</span></span>
          <span className="meta-item">tokens: <span className="meta-val">{result.meta.tokens_retrieved}</span></span>
          <span className="meta-item">reranked: <span className="meta-val">{result.meta.reranked?'✓':'✗'}</span></span>
        </div>
        <div style={{marginTop:14}}>
          <div style={{fontSize:11,color:C.textDim,marginBottom:8,textTransform:'uppercase',letterSpacing:'0.8px'}}>Retrieved Sources</div>
          <div className="source-list">
            {result.sources.map(s=>(
              <div key={s.id} className="source-card">
                <div className="source-top">
                  <span className="source-title">{s.title}</span>
                  <span className="badge badge-blue">{s.category}</span>
                </div>
                <div className="source-excerpt">{s.excerpt}</div>
                <div className="score-bar-wrap">
                  <div className="score-bar" style={{width:pct(s.score)}}/>
                </div>
                <div className="tag-row">
                  {s.tags.map(t=><span key={t} className="tag">{t}</span>)}
                  <span style={{marginLeft:'auto',fontSize:10,color:C.textDim,fontFamily:'JetBrains Mono'}}>
                    relevance: {pct(s.score)} · views: {s.views} · {s.updated}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </>)}
    </div>
  );
}

// ─── Agent Panel ──────────────────────────────────────────────────────────────
function AgentPanel() {
  const [task, setTask] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AgentResult|null>(null);
  const [visSteps, setVisSteps] = useState(0);
  const SUGGESTIONS = [
    'Troubleshoot E031 safety door interlock fault on Line 3',
    'What maintenance is required when spindle vibration exceeds 4mm/s?',
    'How do I integrate SAP production orders with MES via REST API?',
    'What LLM should I use for fast inference in a RAG pipeline?',
    'Walk me through commissioning a new robotic welding cell',
  ];
  const run = async () => {
    if (!task.trim()) return;
    setLoading(true); setResult(null); setVisSteps(0);
    try {
      const r = await api.agentRun(task);
      setResult(r);
      let i = 0;
      const int = setInterval(()=>{ i++; setVisSteps(i); if(i>=r.steps.length) clearInterval(int); },200);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  };
  return (
    <div>
      <div className="input-row">
        <input className="inp" placeholder="Describe a complex engineering task…" value={task}
          onChange={e=>setTask(e.target.value)} onKeyDown={e=>e.key==='Enter'&&run()}/>
        <button className="btn btn-primary" onClick={run} disabled={loading||!task.trim()}>
          {loading?<span className="spinner"/>:<Icon d={Icons.agent}/>} {loading?'Running…':'Run Agent'}
        </button>
      </div>
      <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:14}}>
        {SUGGESTIONS.map(s=>(
          <button key={s} className="btn btn-ghost btn-sm" onClick={()=>setTask(s)}
            style={{fontSize:11}}>{s}</button>
        ))}
      </div>
      {(loading||result) && (
        <div className="steps-wrap" style={{marginBottom:16}}>
          {(result?.steps??Array.from({length:7},(_,i)=>({step:i+1,action:'',tool:'',result:'',ms:0}))).map((s,i)=>{
            const done = visSteps > i;
            const active = visSteps === i && loading;
            return (
              <div key={i} className={`step-row ${done?'done':''} ${active?'active':''}`}>
                <div className={`step-num ${done?'done':''} ${active?'active':''}`}>
                  {done?'✓':active?<span className="spinner"/>:i+1}
                </div>
                <div className="step-body">
                  <div className="step-action">{s.action||`Step ${i+1}`}</div>
                  <div className="step-tool">{s.tool||'—'}</div>
                  {done&&s.result&&<div className="step-result">{s.result}</div>}
                </div>
                {done&&s.ms&&<div className="step-ms">{fmtMs(s.ms)}</div>}
              </div>
            );
          })}
        </div>
      )}
      {result && (<>
        <div style={{marginBottom:8,display:'flex',gap:8,alignItems:'center'}}>
          <span className="badge badge-purple">Intent: {result.intent}</span>
          <span className="badge badge-blue">Model: {result.model}</span>
          <span className="badge badge-green">{result.ctx_tokens} ctx tokens</span>
        </div>
        <div className="answer-box">{result.answer}</div>
        <div style={{marginTop:12}}>
          <div style={{fontSize:11,color:C.textDim,marginBottom:8,textTransform:'uppercase',letterSpacing:'.8px'}}>Documents Used</div>
          {result.docs_used.map((d,i)=>(
            <div key={i} style={{display:'flex',alignItems:'center',gap:10,padding:'6px 10px',background:C.bg0,borderRadius:6,marginBottom:4,border:`1px solid ${C.borderFaint}`}}>
              <span style={{fontSize:12,flex:1}}>{d.title}</span>
              <span className="badge badge-blue">{d.category}</span>
              <span style={{fontSize:11,fontFamily:'JetBrains Mono',color:C.accentBright}}>{pct(d.score)}</span>
            </div>
          ))}
        </div>
      </>)}
    </div>
  );
}

// ─── Knowledge Panel ──────────────────────────────────────────────────────────
function KnowledgePanel() {
  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [ingesting, setIngesting] = useState(false);
  const [form, setForm] = useState({title:'',category:'Engineering',content:'',tags:''});

  const load = useCallback(async()=>{
    setLoading(true);
    try{const r=await api.listKnowledge();setDocs(r.documents);}catch{}finally{setLoading(false);}
  },[]);
  useEffect(()=>{load();},[load]);

  const ingest = async()=>{
    if(!form.title||!form.content) return;
    setIngesting(true);
    try{
      await api.ingestDoc(form.title,form.category,form.content,form.tags.split(',').map(t=>t.trim()).filter(Boolean));
      setForm({title:'',category:'Engineering',content:'',tags:''}); setAdding(false); load();
    }catch{}finally{setIngesting(false);}
  };

  const CATS = ['Engineering','Fault Codes','Maintenance','Quality','IT / Integration','AI / ML','DevOps'];
  const CAT_COLORS: Record<string,string> = {'Engineering':'badge-blue','Fault Codes':'badge-red','Maintenance':'badge-amber','Quality':'badge-green','IT / Integration':'badge-purple','AI / ML':'badge-purple','DevOps':'badge-blue'};

  return (
    <div>
      <div style={{display:'flex',gap:8,marginBottom:16}}>
        <button className="btn btn-primary btn-sm" onClick={()=>setAdding(a=>!a)}>
          <Icon d={adding?Icons.x:Icons.plus} size={12}/> {adding?'Cancel':'Add Document'}
        </button>
        <button className="btn btn-ghost btn-sm" onClick={load}><Icon d={Icons.refresh} size={12}/> Refresh</button>
        <span style={{marginLeft:'auto',fontSize:12,color:C.textDim}}>{docs.length} documents indexed</span>
      </div>
      {adding && (
        <div className="panel" style={{marginBottom:16}}>
          <div className="panel-header"><div className="panel-title">Ingest New Document</div></div>
          <div className="panel-body" style={{display:'flex',flexDirection:'column',gap:10}}>
            <div className="input-row" style={{margin:0}}>
              <input className="inp" placeholder="Document title" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/>
              <select className="inp" style={{width:160,flex:'none'}} value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
                {CATS.map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <textarea className="inp" placeholder="Document content (paste SOPs, specs, procedures…)" value={form.content} onChange={e=>setForm(f=>({...f,content:e.target.value}))}/>
            <input className="inp" placeholder="Tags (comma-separated)" value={form.tags} onChange={e=>setForm(f=>({...f,tags:e.target.value}))}/>
            <div>
              <button className="btn btn-primary" onClick={ingest} disabled={ingesting||!form.title||!form.content}>
                {ingesting?<span className="spinner"/>:<Icon d={Icons.db} size={12}/>} {ingesting?'Indexing…':'Chunk → Embed → Index'}
              </button>
            </div>
          </div>
        </div>
      )}
      {loading ? <div className="empty-state">Loading knowledge base…</div> : (
        <div className="kb-grid">
          {docs.map(d=>(
            <div key={d.id} className="kb-card">
              <div className="kb-title">{d.title}</div>
              <div className="kb-cat">
                <span className={`badge ${CAT_COLORS[d.category]||'badge-blue'}`}>{d.category}</span>
              </div>
              <div className="tag-row" style={{marginBottom:8}}>
                {d.tags.slice(0,4).map(t=><span key={t} className="tag">{t}</span>)}
              </div>
              <div className="kb-stats">
                <span className="kb-stat">{d.words} words</span>
                <span className="kb-stat">· {d.views} views</span>
                <span className="kb-stat">· {d.updated}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Eval Panel ──────────────────────────────────────────────────────────────
const DEFAULT_CASES: EvalCase[] = [
  {query:'Robot arm calibration steps',expected:'robot_calibration SOP CAL-7'},
  {query:'PLC E031 error',expected:'safety door interlock tripped'},
  {query:'Coolant pH maintenance',expected:'pH 8.5–9.5 Blaser Swisslube'},
  {query:'Engine block head bolt torque',expected:'25 Nm then 50 Nm then 90 degrees'},
  {query:'SAP MES sync frequency',expected:'5 minutes delta last_modified_utc'},
];

function EvalPanel() {
  const [runs, setRuns] = useState<EvalRun[]>([]);
  const [name, setName] = useState('eval-run-001');
  const [cases, setCases] = useState<EvalCase[]>(DEFAULT_CASES);
  const [running, setRunning] = useState(false);
  const [polling, setPolling] = useState(false);
  const [selected, setSelected] = useState<EvalRun|null>(null);

  const loadRuns = useCallback(async()=>{
    try{const r=await api.getEvalRuns();setRuns(r.runs);}catch{}
  },[]);
  useEffect(()=>{loadRuns();},[loadRuns]);

  const startEval = async()=>{
    setRunning(true);
    try{
      await api.runEval(name,cases);
      setPolling(true);
      const int = setInterval(async()=>{
        await loadRuns();
        const all = await api.getEvalRuns();
        const r = all.runs.find(r=>r.name===name&&r.status==='complete');
        if(r){clearInterval(int);setPolling(false);setSelected(r);}
      },600);
    }catch{}finally{setRunning(false);}
  };

  const addCase = ()=>setCases(c=>[...c,{query:'',expected:''}]);
  const updateCase = (i:number,field:'query'|'expected',val:string)=>
    setCases(c=>c.map((cc,j)=>j===i?{...cc,[field]:val}:cc));
  const removeCase = (i:number)=>setCases(c=>c.filter((_,j)=>j!==i));

  return (
    <div>
      <div className="two-col" style={{marginBottom:16}}>
        <div>
          <div className="panel">
            <div className="panel-header">
              <div className="panel-title"><Icon d={Icons.eval}/> Test Cases</div>
              <button className="btn btn-ghost btn-sm" onClick={addCase}><Icon d={Icons.plus} size={12}/> Add</button>
            </div>
            <div className="panel-body" style={{display:'flex',flexDirection:'column',gap:8}}>
              <div className="input-row" style={{margin:0}}>
                <input className="inp" placeholder="Run name" value={name} onChange={e=>setName(e.target.value)} style={{flex:'none',width:180}}/>
                <button className="btn btn-primary" onClick={startEval} disabled={running||polling||cases.length===0}>
                  {(running||polling)?<span className="spinner"/>:<Icon d={Icons.zap} size={12}/>} {running?'Starting…':polling?'Running…':'Run Eval'}
                </button>
              </div>
              {cases.map((c,i)=>(
                <div key={i} className="eval-case-row">
                  <input className="inp" placeholder="Query" value={c.query} onChange={e=>updateCase(i,'query',e.target.value)} style={{fontSize:12}}/>
                  <input className="inp" placeholder="Expected keywords" value={c.expected} onChange={e=>updateCase(i,'expected',e.target.value)} style={{fontSize:12}}/>
                  <button className="btn btn-ghost btn-sm" onClick={()=>removeCase(i)} style={{padding:'5px 8px'}}>
                    <Icon d={Icons.trash} size={12}/>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div>
          <div className="panel">
            <div className="panel-header"><div className="panel-title"><Icon d={Icons.logs}/> Run History</div></div>
            <div className="panel-body" style={{display:'flex',flexDirection:'column',gap:6}}>
              {runs.length===0&&<div style={{fontSize:12,color:C.textDim}}>No runs yet</div>}
              {runs.map(r=>(
                <div key={r.id} onClick={()=>setSelected(r)}
                  style={{padding:'8px 10px',background:selected?.id===r.id?C.accentDim:C.bg0,border:`1px solid ${selected?.id===r.id?C.accent:C.borderFaint}`,borderRadius:7,cursor:'pointer'}}>
                  <div style={{display:'flex',alignItems:'center',gap:8}}>
                    <span style={{fontSize:12,fontWeight:600,flex:1}}>{r.name}</span>
                    <span className={`badge ${r.status==='complete'?'badge-green':r.status==='running'?'badge-amber':'badge-blue'}`}>{r.status}</span>
                  </div>
                  {r.scores&&<div style={{fontSize:11,color:C.textMuted,fontFamily:'JetBrains Mono',marginTop:3}}>
                    pass rate: {pct(r.scores.pass_rate)} · rouge-L: {r.scores.rouge_l}
                  </div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {selected?.scores && (
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">Results: {selected.name}</div>
            <span className={`badge ${selected.scores.pass_rate>0.8?'badge-green':selected.scores.pass_rate>0.6?'badge-amber':'badge-red'}`}>
              {selected.scores.passing}/{selected.scores.total} passing
            </span>
          </div>
          <div className="panel-body">
            <div className="score-grid">
              <div className="score-tile">
                <div className="score-big" style={{color:scoreColor(selected.scores.rouge_l)}}>{selected.scores.rouge_l}</div>
                <div className="score-label">ROUGE-L</div>
              </div>
              <div className="score-tile">
                <div className="score-big" style={{color:scoreColor(selected.scores.groundedness)}}>{selected.scores.groundedness}</div>
                <div className="score-label">Groundedness</div>
              </div>
              <div className="score-tile">
                <div className="score-big" style={{color:scoreColor(selected.scores.pass_rate)}}>{pct(selected.scores.pass_rate)}</div>
                <div className="score-label">Pass Rate</div>
              </div>
            </div>
            <div>
              <div style={{display:'grid',gridTemplateColumns:'2fr 1fr 1fr 1fr 60px',gap:8,padding:'6px 12px',fontSize:10,color:C.textDim,textTransform:'uppercase',letterSpacing:'.8px',borderBottom:`1px solid ${C.borderFaint}`}}>
                <span>Query</span><span>Retrieved</span><span>ROUGE-L</span><span>Grounded</span><span>Pass</span>
              </div>
              {selected.results.map((r,i)=>(
                <div key={i} className="eval-result-row">
                  <span style={{color:C.text,fontSize:12}}>{r.query}</span>
                  <span style={{color:C.textMuted,fontSize:11,fontFamily:'JetBrains Mono'}}>{r.retrieved.slice(0,30)}…</span>
                  <span style={{color:scoreColor(r.rouge_l),fontFamily:'JetBrains Mono',fontSize:12}}>{r.rouge_l}</span>
                  <span style={{color:scoreColor(r.groundedness),fontFamily:'JetBrains Mono',fontSize:12}}>{r.groundedness}</span>
                  <span style={{fontSize:14}}>{r.pass?'✅':'❌'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Pipeline Panel ───────────────────────────────────────────────────────────
const STAGE_ICONS: Record<string,string> = {extract:'📥',validate:'✅',transform:'⚙️',embed:'🧠',index:'🗄️',verify:'🔍'};
const SOURCES = ['SharePoint / PLM','OPC-UA / SCADA','SAP ERP','PostgreSQL / CMMS','File Upload'];
const TARGETS = ['FAISS + pgvector','InfluxDB (TimescaleDB)','Elasticsearch','OpenSearch'];

function PipelinePanel() {
  const [runs, setRuns] = useState<PipelineRun[]>([]);
  const [source, setSource] = useState(SOURCES[0]);
  const [target, setTarget] = useState(TARGETS[0]);
  const [triggering, setTriggering] = useState(false);
  const [polling, setPolling] = useState(false);

  const loadRuns = useCallback(async()=>{
    try{const r=await api.getPipelineRuns();setRuns(r.runs);}catch{}
  },[]);
  useEffect(()=>{loadRuns();},[loadRuns]);

  const trigger = async()=>{
    setTriggering(true);
    try{
      await api.triggerPipeline(source,target);
      setPolling(true);
      const int = setInterval(async()=>{
        const r = await api.getPipelineRuns();
        setRuns(r.runs);
        if(r.runs[0]?.status==='complete'){clearInterval(int);setPolling(false);}
      },400);
    }catch{}finally{setTriggering(false);}
  };

  return (
    <div>
      <div className="panel" style={{marginBottom:16}}>
        <div className="panel-header"><div className="panel-title"><Icon d={Icons.pipeline}/> Trigger Ingestion Pipeline</div></div>
        <div className="panel-body">
          <div className="input-row">
            <select className="inp" value={source} onChange={e=>setSource(e.target.value)}>
              {SOURCES.map(s=><option key={s}>{s}</option>)}
            </select>
            <span style={{alignSelf:'center',color:C.textDim,fontSize:14}}>→</span>
            <select className="inp" value={target} onChange={e=>setTarget(e.target.value)}>
              {TARGETS.map(t=><option key={t}>{t}</option>)}
            </select>
            <button className="btn btn-primary" onClick={trigger} disabled={triggering||polling}>
              {(triggering||polling)?<span className="spinner"/>:<Icon d={Icons.zap} size={12}/>} {triggering?'Starting…':polling?'Running…':'Run Pipeline'}
            </button>
          </div>
        </div>
      </div>
      {runs.map(run=>(
        <div key={run.id} className="panel" style={{marginBottom:12}}>
          <div className="panel-header">
            <div className="panel-title">
              <div className="live-dot" style={{width:8,height:8,background:run.status==='complete'?C.green:C.amber}}/>
              {run.source} → {run.target}
            </div>
            <div style={{display:'flex',gap:8,alignItems:'center'}}>
              <span style={{fontSize:12,fontFamily:'JetBrains Mono',color:C.accentBright}}>{run.records.toLocaleString()} records</span>
              <span className={`badge ${run.status==='complete'?'badge-green':'badge-amber'}`}>{run.status}</span>
              <span style={{fontSize:11,color:C.textDim,fontFamily:'JetBrains Mono'}}>{run.ts}</span>
            </div>
          </div>
          <div className="panel-body">
            <div className="pipeline-stages">
              {(run.stages.length>0?run.stages:Array.from({length:6},(_,i)=>({name:['extract','validate','transform','embed','index','verify'][i],desc:'Pending…',records:0,status:'pending',ms:0}))).map(s=>(
                <div key={s.name} className="stage-row">
                  <div className="stage-icon" style={{background:s.status==='done'?C.greenDim:C.bg3}}>
                    {STAGE_ICONS[s.name]||'⚙️'}
                  </div>
                  <div style={{flex:1}}>
                    <div className="stage-name">{s.name}</div>
                    <div className="stage-desc">{s.desc}</div>
                  </div>
                  {s.status==='done'&&<>
                    <span style={{fontSize:11,fontFamily:'JetBrains Mono',color:C.textDim}}>{fmtMs(s.ms)}</span>
                    <span className="stage-recs">+{s.records.toLocaleString()}</span>
                  </>}
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Local LLM Panel ──────────────────────────────────────────────────────────
const MODELS = [
  {name:'Llama-3.1-8B-Instruct',size:'4.9 GB',ctx:'128k',speed:'~45 tok/s',status:'ready',use:'Speed-optimized RAG'},
  {name:'Qwen2.5-14B-Instruct',size:'8.8 GB',ctx:'128k',speed:'~22 tok/s',status:'ready',use:'Accuracy-optimized agent'},
  {name:'Mistral-7B-Instruct',size:'4.1 GB',ctx:'32k',speed:'~55 tok/s',status:'ready',use:'Fault code classification'},
  {name:'DeepSeek-R1-8B',size:'5.0 GB',ctx:'64k',speed:'~38 tok/s',status:'idle',use:'Chain-of-thought reasoning'},
  {name:'bge-large-en-v1.5',size:'1.3 GB',ctx:'512 tokens',speed:'~800 embed/s',status:'ready',use:'1024-dim embeddings'},
  {name:'ms-marco-MiniLM-L-6-v2',size:'80 MB',ctx:'512 tokens',speed:'~2000/s',status:'ready',use:'Cross-encoder reranking'},
];
const OLLAMA_CODE = `# Start Neuron with local Ollama backend
ollama pull llama3.1:8b
ollama pull qwen2.5:14b

# Neuron auto-detects Ollama on :11434
export NEURON_LLM_PROVIDER=ollama
export NEURON_EMBED_MODEL=bge-large-en-v1.5
uvicorn main:app --reload`;

function LLMPanel() {
  const [selected, setSelected] = useState('Llama-3.1-8B-Instruct');
  return (
    <div>
      <div className="two-col">
        <div>
          <div style={{fontSize:11,color:C.textDim,marginBottom:10,textTransform:'uppercase',letterSpacing:'.8px'}}>Available Models — Ollama / llama.cpp</div>
          <div className="local-llm-grid">
            {MODELS.map(m=>(
              <div key={m.name} className="llm-row" onClick={()=>setSelected(m.name)}
                style={{cursor:'pointer',border:`1px solid ${selected===m.name?C.accent:C.borderFaint}`,background:selected===m.name?`rgba(99,102,241,0.08)`:C.bg0}}>
                <div>
                  <div className="llm-name">{m.name}</div>
                  <div className="llm-meta">{m.size} · {m.ctx} ctx · {m.speed}</div>
                  <div style={{fontSize:11,color:C.textDim,marginTop:2}}>{m.use}</div>
                </div>
                <span className={`badge ${m.status==='ready'?'badge-green':'badge-amber'}`}>{m.status}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div style={{fontSize:11,color:C.textDim,marginBottom:10,textTransform:'uppercase',letterSpacing:'.8px'}}>Quick Start — Ollama Integration</div>
          <div style={{background:C.bg0,border:`1px solid ${C.borderFaint}`,borderRadius:8,padding:16,marginBottom:12}}>
            <pre style={{fontFamily:'JetBrains Mono',fontSize:11,color:C.greenText,lineHeight:1.7,whiteSpace:'pre-wrap'}}>{OLLAMA_CODE}</pre>
          </div>
          <div style={{fontSize:11,color:C.textDim,marginBottom:10,textTransform:'uppercase',letterSpacing:'.8px'}}>Architecture</div>
          <div style={{background:C.bg0,border:`1px solid ${C.borderFaint}`,borderRadius:8,padding:14,display:'flex',flexDirection:'column',gap:8}}>
            {[
              ['Query → Embedding','all-MiniLM-L6-v2 (384d) or bge-large-en-v1.5 (1024d)'],
              ['Retrieval','FAISS IVF-Flat + pgvector hybrid search'],
              ['Reranking','cross-encoder/ms-marco-MiniLM-L-6-v2'],
              ['Generation','Qwen2.5-14B or Llama-3.1-8B via Ollama'],
              ['Guardrails','Pydantic schema + no-PII validator'],
              ['Eval','ROUGE-L + groundedness score per run'],
            ].map(([k,v])=>(
              <div key={k} style={{display:'flex',gap:10,fontSize:12}}>
                <span style={{color:C.accentBright,fontFamily:'JetBrains Mono',flexShrink:0,width:160}}>{k}</span>
                <span style={{color:C.textMuted}}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Logs Panel ───────────────────────────────────────────────────────────────
function LogsPanel() {
  const [logs, setLogs] = useState<QueryLog[]>([]);
  const [stats, setStats] = useState<Stats|null>(null);
  const [wsLog, setWsLog] = useState<{text:string;ev:string}[]>([]);
  const wsRef = useRef<WebSocket|null>(null);

  const load = useCallback(async()=>{
    try{
      const [l,s]=await Promise.all([api.getLogs(),api.getStats()]);
      setLogs(l.logs); setStats(s);
    }catch{}
  },[]);

  useEffect(()=>{
    load();
    // WebSocket live feed
    try {
      const ws = new WebSocket('ws://localhost:8000/ws');
      wsRef.current = ws;
      ws.onmessage = e=>{
        const d = JSON.parse(e.data);
        setWsLog(prev=>[{text:JSON.stringify(d.data).slice(0,80),ev:d.event},...prev.slice(0,30)]);
        load();
      };
    } catch {}
    const int = setInterval(load, 3000);
    return ()=>{clearInterval(int);wsRef.current?.close();};
  },[load]);

  return (
    <div>
      {stats && (
        <div style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:10,marginBottom:16}}>
          {[
            ['Queries',stats.total_queries,''],
            ['KB Docs',stats.knowledge_docs,''],
            ['Agent Sessions',stats.agent_sessions,''],
            ['Avg Latency',`${stats.avg_latency_ms}ms`,''],
            ['Eval Runs',stats.eval_runs,''],
            ['Pipelines',stats.pipeline_runs,''],
          ].map(([l,v])=>(
            <div key={String(l)} className="stat-card" style={{padding:'12px 14px'}}>
              <div className="stat-label" style={{fontSize:9}}>{l}</div>
              <div className="stat-val" style={{fontSize:20}}>{v}</div>
            </div>
          ))}
        </div>
      )}
      <div className="panel" style={{marginBottom:16}}>
        <div className="panel-header">
          <div className="panel-title"><div className="live-dot"/> WebSocket Live Feed</div>
          <span style={{fontSize:11,color:C.textDim,fontFamily:'JetBrains Mono'}}>ws://localhost:8000/ws</span>
        </div>
        <div className="panel-body" style={{padding:'12px 14px'}}>
          <div className="ws-log">
            {wsLog.length===0&&<span style={{color:C.textDim}}>Waiting for events… (run a query to see live updates)</span>}
            {wsLog.map((l,i)=>(
              <span key={i} className={`ws-line ev-${l.ev.split('_')[0]}`}>
                [{l.ev}] {l.text}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title"><Icon d={Icons.logs}/> Query Log</div>
          <button className="btn btn-ghost btn-sm" onClick={load}><Icon d={Icons.refresh} size={12}/> Refresh</button>
        </div>
        <div>
          {logs.length===0 ? <div className="empty-state">No queries yet — run a search above</div> : (
            <table className="log-table">
              <thead><tr><th>ID</th><th>Query</th><th>Top Doc</th><th>Docs</th><th>Latency</th><th>Time</th></tr></thead>
              <tbody>
                {logs.map(l=>(
                  <tr key={l.id}>
                    <td>{l.id}</td>
                    <td style={{color:C.text,maxWidth:260,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{l.query}</td>
                    <td style={{maxWidth:200,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',color:C.textMuted}}>{l.top}</td>
                    <td>{l.docs}</td>
                    <td style={{color:l.ms>500?C.amber:C.green}}>{fmtMs(l.ms)}</td>
                    <td>{l.ts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── App Shell ────────────────────────────────────────────────────────────────
type Tab = 'rag'|'agent'|'knowledge'|'eval'|'pipeline'|'llm'|'logs';

const NAV: { id:Tab; label:string; icon:string; section?:string }[] = [
  {id:'rag',label:'RAG Query',icon:Icons.rag,section:'Retrieval'},
  {id:'agent',label:'AI Agent',icon:Icons.agent},
  {id:'knowledge',label:'Knowledge Base',icon:Icons.knowledge,section:'Data'},
  {id:'pipeline',label:'Data Pipeline',icon:Icons.pipeline},
  {id:'eval',label:'Eval Harness',icon:Icons.eval,section:'Quality'},
  {id:'llm',label:'Local LLM',icon:Icons.llm,section:'Infrastructure'},
  {id:'logs',label:'Logs & Telemetry',icon:Icons.logs},
];

const PANEL_INFO: Record<Tab,{title:string;badge:string;badgeCls:string}> = {
  rag: {title:'RAG Query Engine',badge:'FAISS IVF-Flat',badgeCls:'badge-blue'},
  agent: {title:'Multi-Step AI Agent',badge:'7-step pipeline',badgeCls:'badge-purple'},
  knowledge: {title:'Knowledge Base',badge:'12 documents',badgeCls:'badge-green'},
  eval: {title:'Eval Harness',badge:'ROUGE-L + Groundedness',badgeCls:'badge-amber'},
  pipeline: {title:'Data Ingestion Pipeline',badge:'6-stage',badgeCls:'badge-blue'},
  llm: {title:'Local LLM Registry',badge:'Ollama / llama.cpp',badgeCls:'badge-purple'},
  logs: {title:'Logs & Telemetry',badge:'Live WebSocket',badgeCls:'badge-green'},
};

export function App() {
  const [tab, setTab] = useState<Tab>('rag');
  const [healthy, setHealthy] = useState<boolean|null>(null);
  const [stats, setStats] = useState<Stats|null>(null);

  useEffect(()=>{
    injectStyles();
    api.health().then(()=>setHealthy(true)).catch(()=>setHealthy(false));
    api.getStats().then(setStats).catch(()=>{});
  },[]);

  const info = PANEL_INFO[tab];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-mark">N</div>
          <div>
            <div className="logo-name">Neuron</div>
            <div className="logo-ver">v2.0.0 · Engineering AI</div>
          </div>
        </div>
        <nav className="nav">
          {NAV.map((item,i)=>(
            <React.Fragment key={item.id}>
              {item.section && <div className="nav-section">{item.section}</div>}
              <button className={`nav-item ${tab===item.id?'active':''}`} onClick={()=>setTab(item.id)}>
                <Icon d={item.icon} size={15}/>
                {item.label}
              </button>
            </React.Fragment>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}>
            <span className={`status-dot ${healthy===false?'offline':''}`}/>
            <span style={{fontSize:12,color:healthy===false?C.red:healthy===true?C.green:C.textDim}}>
              {healthy===null?'Connecting…':healthy?'API Online':'API Offline'}
            </span>
          </div>
          {stats && <div style={{fontSize:10,color:C.textDim,fontFamily:'JetBrains Mono'}}>
            {stats.knowledge_docs} docs · {stats.total_queries} queries
          </div>}
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <div className="topbar-left">
            <span className="page-title">{info.title}</span>
            <span className={`badge ${info.badgeCls}`}>{info.badge}</span>
          </div>
          <div className="topbar-right">
            <span className="model-chip">Qwen2.5-14B · Llama-3.1-8B</span>
            <span className="model-chip">384-dim FAISS</span>
            <span className="model-chip">FastAPI 0.111</span>
          </div>
        </div>
        <div className="content">
          {tab==='rag' && (
            <div>
              <div className="stat-row">
                <div className="stat-card"><div className="stat-label">Index Type</div><div className="stat-val" style={{fontSize:16,color:C.accentBright}}>FAISS IVF</div><div className="stat-sub">384-dim · all-MiniLM-L6-v2</div></div>
                <div className="stat-card"><div className="stat-label">Documents</div><div className="stat-val">{stats?.knowledge_docs??12}</div><div className="stat-sub">chunked + embedded</div></div>
                <div className="stat-card"><div className="stat-label">Avg Latency</div><div className="stat-val" style={{fontSize:20,color:C.green}}>{stats?.avg_latency_ms??0}<span style={{fontSize:12}}> ms</span></div><div className="stat-sub">including reranking</div></div>
                <div className="stat-card"><div className="stat-label">Queries</div><div className="stat-val">{stats?.total_queries??0}</div><div className="stat-sub">this session</div></div>
              </div>
              <div className="panel">
                <div className="panel-header"><div className="panel-title"><Icon d={Icons.rag}/> Retrieval-Augmented Generation</div></div>
                <div className="panel-body"><RAGPanel/></div>
              </div>
            </div>
          )}
          {tab==='agent' && (
            <div>
              <div className="stat-row">
                <div className="stat-card"><div className="stat-label">Pipeline Steps</div><div className="stat-val">7</div><div className="stat-sub">intent → rerank → guardrails</div></div>
                <div className="stat-card"><div className="stat-label">Sessions</div><div className="stat-val">{stats?.agent_sessions??0}</div><div className="stat-sub">this session</div></div>
                <div className="stat-card"><div className="stat-label">Model</div><div className="stat-val" style={{fontSize:16,color:C.purpleText}}>Qwen2.5</div><div className="stat-sub">14B local via Ollama</div></div>
                <div className="stat-card"><div className="stat-label">Intents</div><div className="stat-val">7</div><div className="stat-sub">fault/proc/spec/maint/int/ai/devops</div></div>
              </div>
              <div className="panel">
                <div className="panel-header"><div className="panel-title"><Icon d={Icons.agent}/> Agentic Reasoning Pipeline</div></div>
                <div className="panel-body"><AgentPanel/></div>
              </div>
            </div>
          )}
          {tab==='knowledge' && <div className="panel"><div className="panel-header"><div className="panel-title"><Icon d={Icons.knowledge}/> Engineering Knowledge Base</div></div><div className="panel-body"><KnowledgePanel/></div></div>}
          {tab==='eval' && <EvalPanel/>}
          {tab==='pipeline' && <PipelinePanel/>}
          {tab==='llm' && <div className="panel"><div className="panel-header"><div className="panel-title"><Icon d={Icons.llm}/> Local LLM Registry</div></div><div className="panel-body"><LLMPanel/></div></div>}
          {tab==='logs' && <LogsPanel/>}
        </div>
      </div>
    </div>
  );
}
