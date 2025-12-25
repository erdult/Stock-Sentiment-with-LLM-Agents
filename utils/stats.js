// Utilities for basic statistical calculations
export function pearsonCorrelation(x, y) {
  if (!Array.isArray(x) || !Array.isArray(y)) return null;
  if (x.length !== y.length) return null;
  const n = x.length;
  if (n < 2) return null;

  // ensure numeric arrays
  const xn = x.map(Number).filter(v => Number.isFinite(v));
  const yn = y.map(Number).filter(v => Number.isFinite(v));
  if (xn.length !== n || yn.length !== n) return null;

  const meanX = xn.reduce((a, b) => a + b, 0) / n;
  const meanY = yn.reduce((a, b) => a + b, 0) / n;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xn[i] - meanX;
    const dy = yn[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return null;
  return num / denom;
}

// compute post-window returns for a list of price points (ordered oldest->newest)
// priceHistory: [{date: 'YYYY-MM-DD', close: Number}]
// sentimentDates: array of dates (strings)
// windowDays: integer >=1
export function computePostReturns(priceHistory, sentimentDates, windowDays = 3) {
  if (!Array.isArray(priceHistory) || !Array.isArray(sentimentDates)) return [];
  const dateToIndex = {};
  for (let i = 0; i < priceHistory.length; i++) {
    dateToIndex[priceHistory[i].date] = i;
  }

  const results = [];
  for (const d of sentimentDates) {
    // find index on or after date d
    let idx = dateToIndex[d];
    if (idx === undefined) {
      // find first price date > d
      idx = priceHistory.findIndex(p => p.date >= d);
    }
    if (idx === -1 || idx === undefined) {
      continue; // no matching price
    }
    const endIdx = idx + windowDays;
    if (endIdx >= priceHistory.length) continue; // insufficient future data
    const start = priceHistory[idx].close;
    const end = priceHistory[endIdx].close;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start === 0) continue;
    const ret = (end - start) / start;
    results.push({ date: priceHistory[idx].date, ret });
  }

  return results; // array of {date, ret}
}
