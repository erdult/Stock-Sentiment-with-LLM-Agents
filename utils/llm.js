import * as openrouter from "./openrouter.js";
import { callOpenAI } from "./openai.js";
import { callDeepseek } from "./deepseek.js";

export function getProvider() {
  const p = (process.env.LLM_PROVIDER || "openrouter").toLowerCase();
  if (p === "openai") return "openai";
  if (p === "deepseek" || p === "ds") return "deepseek";
  return "openrouter";
}

export async function callLLM(messages, temperature = 0.2) {
  const provider = getProvider();
  if (provider === "openai") {
    return await callOpenAI(messages, temperature);
  }
  if (provider === "deepseek") {
    return await callDeepseek(messages, temperature);
  }
  // default / openrouter
  return await openrouter.callLLM(messages, temperature);
}
