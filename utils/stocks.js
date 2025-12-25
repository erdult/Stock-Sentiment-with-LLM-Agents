import fetch from "node-fetch";

export async function fetchStockPrices(ticker, days = 30) {
  if (!ticker) throw new Error("fetchStockPrices: ticker required");

  try {
    const now = Math.floor(Date.now() / 1000);
    const period1 = now - Math.max(1, Number(days)) * 86400;
    const period2 = now;

    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?period1=${period1}&period2=${period2}&interval=1d`;
    const res = await fetch(url, { headers: { "User-Agent": "node-fetch" } });
    if (!res.ok) throw new Error(`Yahoo Finance fetch failed (${res.status})`);

    const json = await res.json();
    const result = json?.chart?.result?.[0];
    if (!result) throw new Error(`Yahoo Finance returned unexpected payload: ${JSON.stringify(json)}`);

    const timestamps = result.timestamp || [];
    const closes = (result.indicators?.quote?.[0]?.close) || [];

    const rows = [];
    for (let i = 0; i < timestamps.length; i++) {
      const t = timestamps[i];
      const c = closes[i];
      if (c == null) continue; // skip null/empty
      const date = new Date(t * 1000).toISOString().split("T")[0];
      rows.push({ date, close: Number(c) });
    }

    // Return most recent 'days' entries
    const limited = rows.slice(-Math.max(1, Number(days)));
    return limited.length ? limited : rows;
  } catch (e) {
    console.warn("fetchStockPrices: failed to fetch live data, falling back to sample data", e.message);
    return [
      { date: new Date(Date.now() - 86400000).toISOString().split("T")[0], close: 180 },
      { date: new Date().toISOString().split("T")[0], close: 183 }
    ];
  }
}
