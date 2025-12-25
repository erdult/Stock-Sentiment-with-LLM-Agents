import { fetchStockPrices } from "../utils/stocks.js";
import { saveAgentOutput } from "../utils/runstore.js";

export const marketAgent = async (state) => {
  const runId = state?.runId;
  console.log(`marketAgent: start (run=${runId || 'no-run'} ticker=${state?.ticker})`);
  try { await saveAgentOutput(runId, 'market.input', { ticker: state?.ticker, lookbackDays: state?.lookbackDays }); } catch(e) { console.error('marketAgent: failed to persist input', e); }

  const prices = await fetchStockPrices(state.ticker, state.lookbackDays || 30);

  // compute correlation between daily sentiment and N-day post returns (default 3 days)
  let correlation3d = null;
  try {
    const { pearsonCorrelation, computePostReturns } = await import("../utils/stats.js");
    const daily = (state.dailySentiment || []).map(d => ({ date: d.date, score: Number(d.score) }));
    const sentimentDates = daily.map(d => d.date);
    const returns = computePostReturns(prices, sentimentDates, 3); // 3-day returns

    // align scores and returns by date
    const scoreMap = Object.fromEntries(daily.map(d => [d.date, d.score]));
    const paired = [];
    for (const r of returns) {
      const s = scoreMap[r.date];
      if (s == null || !Number.isFinite(s)) continue;
      paired.push({ score: Number(s), ret: r.ret });
    }

    if (paired.length >= 2) {
      const xs = paired.map(p => p.score);
      const ys = paired.map(p => p.ret);
      correlation3d = pearsonCorrelation(xs, ys);
    }
  } catch (e) {
    console.warn('marketAgent: failed to compute correlation_3d', e.message);
  }

  const result = {
    ...state,
    priceHistory: prices,
    metrics: { correlation_3d: Number.isFinite(correlation3d) ? correlation3d : null }
  };

  console.log(`marketAgent: got ${prices.length} price points`);
  try { await saveAgentOutput(runId, 'market', { priceHistory: prices, metrics: result.metrics }); } catch(e){ console.error('marketAgent: failed to persist run data', e); }
  return result;
};