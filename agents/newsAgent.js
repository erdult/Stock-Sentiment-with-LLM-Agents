import { fetchNews } from "../utils/news.js";
import { scoreSentiment } from "../utils/sentiment.js";
import { saveAgentOutput } from "../utils/runstore.js";
import { callLLM } from "../utils/llm.js";

export const newsAgent = async (state) => {
  const runId = state?.runId;
  console.log(`newsAgent: start (run=${runId || 'no-run'} ticker=${state?.ticker}, lookbackDays=${state?.lookbackDays})`);
  try { await saveAgentOutput(runId, 'news.input', { ticker: state?.ticker, lookbackDays: state?.lookbackDays }); } catch(e) { console.error('newsAgent: failed to persist input', e); }

  const rawArticles = await fetchNews(state.ticker, state.lookbackDays);

  // persist raw articles so we can inspect original fetched data
  try { await saveAgentOutput(runId, 'news.raw', { rawArticles }); } catch(e) { console.error('newsAgent: failed to persist raw articles', e); }

  const scoredArticles = [];

  for (const article of rawArticles) {
    // Use the LLM to select the most relevant description / excerpt for sentiment analysis.
    let chosenText = article.content || article.description || article.title || "";

    try {
      const prompt = `You are a relevance selector. For the given article and the target ticker (${state?.ticker || 'TICKER'}), decide whether the article's description is directly relevant to the ticker or whether the article content contains a more relevant excerpt. Return a JSON object with keys: {"selected": "description"|"content"|"excerpt", "excerpt": "..."}. Only return a JSON object.`;
      const messages = [
        { role: "system", content: "You select the most relevant snippet to judge sentiment relative to the target ticker." },
        { role: "user", content: `${prompt}\n\nTitle: ${article.title}\nDescription: ${article.description || ''}\nContent: ${article.content || ''}` }
      ];

      const resp = await callLLM(messages, 0.2);
      let parsed = null;
      if (typeof resp === 'object') parsed = resp;
      else if (typeof resp === 'string') {
        const match = resp.match(/\{[\s\S]*\}/m);
        if (match) {
          try { parsed = JSON.parse(match[0]); } catch (e) { /* ignore parse error */ }
        }
      }

      if (parsed && parsed.excerpt) {
        if (parsed.selected === 'description' || parsed.selected === 'content' || parsed.selected === 'excerpt') {
          chosenText = parsed.excerpt;
        }
      }
    } catch (e) {
      console.warn('newsAgent: LLM failed to select excerpt, falling back to content/description', e.message);
    }

    // Run sentiment on the article content (or the LLM-picked excerpt)
    let sentiment;
    try {
      sentiment = await scoreSentiment({ title: article.title, description: chosenText });
    } catch (e) {
      console.warn('newsAgent: scoreSentiment failed for article', article.title, e.message);
      sentiment = { score: 0, confidence: 0.2 };
    }

    scoredArticles.push({
      ...article,
      sentiment: sentiment.score,
      confidence: sentiment.confidence
    });
  }

  const dailyMap = {};
  for (const a of scoredArticles) {
    dailyMap[a.date] ??= [];
    dailyMap[a.date].push(a.sentiment);
  }

  const dailySentiment = Object.entries(dailyMap).map(([date, scores]) => ({
    date,
    score: scores.reduce((a, b) => a + b, 0) / scores.length
  }));

  console.log(`newsAgent: processed ${scoredArticles.length} articles; dailySentiment length: ${dailySentiment.length}`);

  try { await saveAgentOutput(runId, 'news', { news: scoredArticles, dailySentiment }); } catch (e) { console.error('newsAgent: failed to persist run data', e); }
  try { await saveAgentOutput(runId, 'newsArticles', { newsArticles: scoredArticles, dailySentiment }); } catch (e) { console.error('newsAgent: failed to persist run data (newsArticles)', e); }

  return {
    ...state,
    newsArticles: scoredArticles,
    dailySentiment
  };
};
