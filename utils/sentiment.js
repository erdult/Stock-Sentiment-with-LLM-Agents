import { callLLM } from "./llm.js";

function simpleSentimentHeuristic(article) {
  const text = `${article.title || ""} ${article.description || ""}`;
  const pos = (text.match(/\b(up|rise|gain|surge|beat|positive|growth|beat expectations)\b/gi) || []).length;
  const neg = (text.match(/\b(down|fall|drop|loss|decline|negative|miss|concern)\b/gi) || []).length;
  if (pos + neg === 0) return { score: 0, confidence: 0.5 };
  const score = (pos - neg) / (pos + neg);
  const confidence = Math.min(1, Math.max(0.15, Math.abs(score) * 0.7 + 0.15));
  return { score: Number(score.toFixed(2)), confidence: Number(confidence.toFixed(2)) };
}

export async function scoreSentiment(article) {
  const prompt = `
You are a financial sentiment analysis agent.

Analyze the sentiment of the following news article about a public company.
Return ONLY a JSON object with:
- score: number between -1 (very negative) and +1 (very positive)
- confidence: number between 0 and 1

Title: ${article.title}
Description: ${article.description}
`;

  let response = await callLLM([
    { role: "system", content: "You analyze financial news sentiment." },
    { role: "user", content: prompt }
  ]);

  // If the LLM already returned an object, use it
  if (typeof response === "object") return response;

  if (typeof response !== "string") {
    console.warn("scoreSentiment: unexpected response type from LLM", response);
    return simpleSentimentHeuristic(article);
  }

  // Try direct JSON parse
  try {
    return JSON.parse(response);
  } catch (e) {
    // Attempt to extract a JSON object from the text (e.g., if the LLM wrapped it in explanation)
    const match = response.match(/\{[\s\S]*\}/m);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch (e2) {
        // fall through to heuristic
      }
    }

    console.warn(
      "scoreSentiment: failed to parse LLM response as JSON, falling back to heuristic. Response:",
      response
    );

    return simpleSentimentHeuristic(article);
  }
}
