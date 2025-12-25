import fetch from "node-fetch";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const DEFAULT_MODEL = process.env.OPENAI_MODEL || "gpt-3.5-turbo";

export async function callOpenAI(messages, temperature = 0.2) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set in the environment");
  }

  const res = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json"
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
    throw new Error(`OpenAI returned a non-JSON response (status ${res.status}).`);
  }

  if (!res.ok) {
    const errMsg = json?.error?.message || JSON.stringify(json);
    throw new Error(`OpenAI API error (status ${res.status}): ${errMsg}`);
  }

  const content = json.choices?.[0]?.message?.content ?? json.choices?.[0]?.text ?? null;
  if (content == null) throw new Error(`OpenAI returned no content: ${JSON.stringify(json)}`);
  return content;
}
