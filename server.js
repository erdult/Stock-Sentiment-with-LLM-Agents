import 'dotenv/config';
import express from "express";
import { appGraph } from "./graph.js";
import path from "path";
import { fileURLToPath } from "url";
import { v4 as uuidv4 } from "uuid";
import { saveRunRequest } from "./utils/runstore.js";

const app = express();

// setup __dirname for ESM and serve static files from /public
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
// serve run artifacts for inspection
app.use('/runs', express.static(path.join(__dirname, 'runs')));

// Serve index.html at root so GET / works in browser
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post("/api/analyze", async (req, res) => {
  const runId = `run-${Date.now()}-${uuidv4().slice(0,8)}`;
  console.log('POST /api/analyze body:', req.body);
  // expose runId as a process-level fallback for legacy agents which didn't receive it
  process.env.LAST_RUN_ID = runId;
  await saveRunRequest(runId, req.body);

  try {
    const { ticker, lookbackDays } = req.body || {};
    if (!ticker) return res.status(400).json({ error: 'Ticker required' });

    console.log(`[${runId}] starting analysis for ${ticker}`);

    const result = await appGraph.invoke({
      ticker,
      lookbackDays: Number.isFinite(lookbackDays) ? lookbackDays : 30,
      runId
    });

    console.log(`[${runId}] analysis complete, returning result`);
    // persist final state
    try { await import("./utils/runstore.js").then(m=>m.saveAgentOutput(runId, 'final', result)); } catch(e){}

    // include runId in response so frontend can fetch artifacts
    res.json({ runId, ...result });
  } catch (e) {
    console.error('Error in /api/analyze:', e);
    const errMsg = (e && e.message) ? e.message : (typeof e === 'string' ? e : 'Unknown error');
    const payload = { error: errMsg };
    if (process.env.NODE_ENV !== 'production' && e && e.stack) payload.stack = e.stack;
    res.status(500).json(payload);
  }
});

console.log(`Startup: LLM_PROVIDER=${process.env.LLM_PROVIDER || '(unset)'} DEEPSEEK_API_KEY=${!!process.env.DEEPSEEK_API_KEY} OPENAI_API_KEY=${!!process.env.OPENAI_API_KEY} OPENROUTER_API_KEY=${!!process.env.OPENROUTER_API_KEY}`);

app.listen(process.env.PORT || 3000, () => {
  console.log(`Server listening on port ${process.env.PORT || 3000}`);
});
