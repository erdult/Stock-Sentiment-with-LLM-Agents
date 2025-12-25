import { callLLM } from "../utils/llm.js";
import { saveAgentOutput } from "../utils/runstore.js";

export const summaryAgent = async (state) => {
  console.log(`summaryAgent: start (ticker=${state?.ticker})`);
  const safeDaily = (state.dailySentiment || []);
  const prompt = `
You are a financial analysis summarization agent.

Given the following metrics and observations, write a concise, neutral summary.
Rules:
- No investment advice
- No predictions
- Reference metrics explicitly
- Acknowledge uncertainty

Ticker: ${state.ticker}

Metrics including correlation between daily sentiment and 3-day post returns:
${JSON.stringify(state.metrics, null, 2)}

Daily Average Sentiment (for recent 5 days):
${JSON.stringify(safeDaily.slice(0, 5), null, 2)}
`;

  let summary;

  // persist input context so we can inspect what summary prompt has
  try { await saveAgentOutput(state?.runId, 'summary.input', { metrics: state.metrics, dailySentiment: safeDaily.slice(0, 50) }); } catch(e) { console.error('summaryAgent: failed to persist input', e); }

  try {
    console.log('summaryAgent: calling LLM');
    summary = await callLLM([
      { role: "system", content: "You summarize financial analysis results." },
      { role: "user", content: prompt }
    ]);
  } catch (e) {
    console.warn('summaryAgent: callLLM failed, returning fallback summary', e.message);
    summary = `[Fallback summary] Could not generate summary: ${e.message}`;
  }

  console.log('summaryAgent: completed');

  try { await saveAgentOutput(state?.runId, 'summary', { summary }); } catch(e) { console.error('summaryAgent: failed to persist run data', e); }

  return {
    ...state,
    summary
  };
};
