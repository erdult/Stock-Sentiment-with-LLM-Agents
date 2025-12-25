import fetch from "node-fetch";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = process.env.OPENROUTER_MODEL || "tngtech/deepseek-r1t-chimera:free";

function simpleSentimentHeuristic(text){
  const pos = (text.match(/\b(up|rise|gain|surge|beat|positive|growth|beat expectations)\b/gi)||[]).length;
  const neg = (text.match(/\b(down|fall|drop|loss|decline|negative|miss|concern)\b/gi)||[]).length;
  if(pos+neg === 0) return { score: 0, confidence: 0.5 };
  const score = (pos - neg) / (pos + neg);
  const confidence = Math.min(1, Math.max(0.15, Math.abs(score) * 0.7 + 0.15));
  return { score: Number(score.toFixed(2)), confidence: Number(confidence.toFixed(2)) };
}

export async function callLLM(messages, temperature = 0.2) {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is not set in the environment");
  }

  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://your-render-app.onrender.com",
      "X-Title": "LangGraph Stock Analysis"
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      messages,
      temperature
    })
  });

  let json;
  try {
    json = await res.json();
  } catch (e) {
    throw new Error(`OpenRouter returned a non-JSON response (status ${res.status}).`);
  }

  if (!res.ok) {
    const errMsg = json?.error?.message || JSON.stringify(json);

    // If the model is not available on OpenRouter, provide a local fallback so the app remains usable during development
    if (res.status === 404 && errMsg && errMsg.includes("No endpoints found")) {
      console.warn("OpenRouter model not found (404). Falling back to local heuristics.");
      const userText = (messages || []).map(m=>m.content||"").join("\n");

      // Heuristic fallback for the sentiment agent (it asks for a JSON object only)
      if (userText.includes("Return ONLY a JSON object")) {
        const heuristic = simpleSentimentHeuristic(userText);
        return JSON.stringify(heuristic);
      }

      // Generic fallback summary text
      return "[Fallback summary] OpenRouter model not available; summary cannot be generated right now.";
    }

    throw new Error(`OpenRouter API error (status ${res.status}): ${errMsg}`);
  }

  if (!json.choices || json.choices.length === 0) {
    throw new Error(`OpenRouter returned no choices: ${JSON.stringify(json)}`);
  }

  const choice = json.choices[0];
  const content = choice?.message?.content ?? choice?.text ?? null;

  if (content == null) {
    throw new Error(`OpenRouter choice has no content: ${JSON.stringify(choice)}`);
  }

  return content;
}
