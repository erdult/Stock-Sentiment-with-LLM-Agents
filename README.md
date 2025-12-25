# Stock Sentiment Agent App

**Stock Sentiment Agent** — Analyze news sentiment and correlate it with short-term stock returns using small, composable agents and LLMs.

![App screenshot](public/CaptureApp.PNG)

## Quick start
create .env file with the following 
DEEPSEEK_API_KEY=XXXX
NEWS_API_KEY=XXXX
LLM_PROVIDER=deepseek

Code also works with OPENROUTER_API_KEY and OPENAI_API_KEY, but most recently testeds with DEEPSEEK_API_KEY


- Install dependencies: `npm ci`
- Start the app: `npm start`
- Open your browser at `http://localhost:3000` → enter a ticker (e.g., `AAPL`) and click **Analyze**

---

For more details about the agents and internals, see the `agents/` and `utils/` folders.

