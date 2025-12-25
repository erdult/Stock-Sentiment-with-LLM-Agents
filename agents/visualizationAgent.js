import { buildCharts } from "../utils/charts.js";
import { saveAgentOutput, saveAgentFile } from "../utils/runstore.js";
import { renderLineChartToJpeg } from "../utils/chartRenderer.js";

export const visualizationAgent = async (state) => {
  const runId = state?.runId;
  console.log(`visualizationAgent: start (run=${runId || 'no-run'} ticker=${state?.ticker})`);
  try { await saveAgentOutput(runId, 'visuals.input', { priceHistory: state.priceHistory, dailySentiment: state.dailySentiment }); } catch(e) { console.error('visualizationAgent: failed to persist input', e); }

  const charts = buildCharts(state.priceHistory, state.dailySentiment);
  console.log(`visualizationAgent: built ${charts.length} charts`);

  try { await saveAgentOutput(runId, 'visuals', { charts }); } catch(e){ console.error('visualizationAgent: failed to persist run data', e); }

  // render JPEGs for charts for easier inspection
  try {
    for (let i = 0; i < charts.length; i++) {
      const c = charts[i];
      // assume c.prices is array of {date, close}
      const pricePoints = (c.prices || []).map(p => ({ y: p.close }));
      // align sentiment by price date (use sentiment score if present for that date)
      const sentMap = (c.sentiment || []).reduce((m, s) => { m[s.date] = s.score; return m; }, {});
      const sentPoints = (c.prices || []).map(p => ({ y: (sentMap[p.date] ?? null) }));
      const jpegBuf = renderLineChartToJpeg(pricePoints, { points2: sentPoints, width: 900, height: 240 });
      const fname = `chart-${i + 1}.jpg`;
      const path = await saveAgentFile(runId, fname, jpegBuf);
      console.log(`visualizationAgent: wrote chart image ${path}`);
    }
  } catch (e) {
    console.error('visualizationAgent: failed to render/save charts', e);
  }

  return {
    ...state,
    charts
  };
};