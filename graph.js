import { StateGraph } from "@langchain/langgraph";
import { coordinator } from "./agents/coordinator.js";
import { newsAgent } from "./agents/newsAgent.js";
import { marketAgent } from "./agents/marketAgent.js";
import { visualizationAgent } from "./agents/visualizationAgent.js";
import { summaryAgent } from "./agents/summaryAgent.js";

import { z } from "zod";

// define a Zod schema (adjust fields to match your expected state)
const stateSchema = z.object({
  id: z.string().optional(),
  status: z.string().optional(),
  runId: z.string().optional(),
  ticker: z.string().optional(),
  lookbackDays: z.number().optional(),
  newsArticles: z.any().optional(),
  dailySentiment: z.any().optional(),
  priceHistory: z.any().optional(),
  charts: z.any().optional(),
  metrics: z.any().optional(),
  summary: z.any().optional()
});


const graph = new StateGraph(stateSchema)
  .addNode("coordinator", coordinator)
  .addNode("news", newsAgent)
  .addNode("market", marketAgent)
  .addNode("visuals", visualizationAgent)
  .addNode("summarizer", summaryAgent)
  .addEdge("coordinator", "news")
  .addEdge("news", "market")
  .addEdge("market", "visuals")
  .addEdge("visuals", "summarizer")
  .setEntryPoint("coordinator");

export const appGraph = graph.compile();
