import { saveAgentOutput } from "../utils/runstore.js";

export const coordinator = async (state) => {
  console.log(`coordinator: start (ticker=${state?.ticker})`);
  console.log('coordinator: incoming state keys', Object.keys(state || {}));
  if (!state.ticker) throw new Error("Ticker required");
  console.log('coordinator: validated ticker');
  try { await saveAgentOutput(state?.runId, 'request-validated', { ticker: state.ticker, lookbackDays: state.lookbackDays, stateKeys: Object.keys(state || {}) }); } catch(e){}
  return { ...state, runId: state.runId || process.env.LAST_RUN_ID };
};