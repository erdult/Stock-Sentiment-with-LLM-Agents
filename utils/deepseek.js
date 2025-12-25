import OpenAI from "openai";

const DEFAULT_MODEL = process.env.DEEPSEEK_MODEL || "deepseek-chat";

console.log("DEEPSEEK_API_KEY:", process.env.DEEPSEEK_API_KEY);


const client = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: process.env.DEEPSEEK_URL || "https://api.deepseek.com"
});

export async function callDeepseek(messages, temperature = 0.2) {
  if (!process.env.DEEPSEEK_API_KEY) {
    throw new Error("DEEPSEEK_API_KEY is not set in the environment");
  }

  let resp;
  try {
    resp = await client.chat.completions.create({
      model: DEFAULT_MODEL,
      messages,
      temperature
    });
  } catch (e) {
    // surface a helpful error
    const msg = e?.message || String(e);
    throw new Error(`Deepseek request failed: ${msg}`);
  }

  const content = resp?.choices?.[0]?.message?.content ?? resp?.choices?.[0]?.text ?? null;
  if (content == null) throw new Error(`Deepseek returned no content: ${JSON.stringify(resp)}`);
  return content;
}
