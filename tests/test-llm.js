import assert from "assert";
import { getProvider, callLLM } from "../utils/llm.js";

// Simple tests that avoid making network calls: verify provider selection and consistent errors when keys are missing
console.log('Running LLM tests...');

process.env.LLM_PROVIDER = '';
assert.strictEqual(getProvider(), 'openrouter', 'Default provider should be openrouter');

process.env.LLM_PROVIDER = 'openai';
assert.strictEqual(getProvider(), 'openai', 'Provider should be openai when set');

// When OPENAI_API_KEY is missing, callLLM with provider=openai should throw a helpful error (no network call will be made for this test)
process.env.OPENAI_API_KEY = '';
process.env.LLM_PROVIDER = 'openai';
(async () => {
  try {
    await callLLM([{ role: 'user', content: 'hi' }]);
    console.error('Expected callLLM to throw when OPENAI_API_KEY is not set');
    process.exit(2);
  } catch (e) {
    console.log('Got expected error for OpenAI missing API key:', e.message.split('\n')[0].slice(0,120));
  }

  // test openrouter path: ensure it throws if OPENROUTER_API_KEY not set
  process.env.LLM_PROVIDER = 'openrouter';
  process.env.OPENROUTER_API_KEY = '';
  try {
    await callLLM([{ role: 'user', content: 'hi' }]);
    console.error('Expected callLLM to throw when OPENROUTER_API_KEY is not set');
    process.exit(2);
  } catch (e) {
    console.log('Got expected error for OpenRouter missing API key:', e.message.split('\n')[0].slice(0,120));
  }

  // test deepseek path: ensure it throws if DEEPSEEK_API_KEY not set
  process.env.LLM_PROVIDER = 'deepseek';
  process.env.DEEPSEEK_API_KEY = '';
  try {
    await callLLM([{ role: 'user', content: 'hi' }]);
    console.error('Expected callLLM to throw when DEEPSEEK_API_KEY is not set');
    process.exit(2);
  } catch (e) {
    console.log('Got expected error for Deepseek missing API key:', e.message.split('\n')[0].slice(0,120));
  }

  console.log('LLM tests completed.');
})();
