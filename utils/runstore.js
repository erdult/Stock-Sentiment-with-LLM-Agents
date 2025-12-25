import fs from "fs/promises";
import path from "path";

const ROOT = path.join(process.cwd(), "runs");

export async function ensureRunDir(runId) {
  const dir = path.join(ROOT, runId);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

export async function saveAgentOutput(runId, agentName, data) {
  // fallback to process-level last run id if not provided
  if (!runId) runId = process.env.LAST_RUN_ID;
  if (!runId) return;
  const dir = await ensureRunDir(runId);
  const file = path.join(dir, `${agentName}.json`);
  try {
    await fs.writeFile(file, JSON.stringify(data, null, 2), "utf-8");
    // append a brief log
    const logline = `${new Date().toISOString()} [${agentName}] wrote ${file}\n`;
    await fs.appendFile(path.join(dir, "log.txt"), logline, "utf-8");
    return file;
  } catch (e) {
    console.error("runstore: failed to save agent output", agentName, e);
  }
}

export async function saveRunRequest(runId, reqBody) {
  if (!runId) runId = process.env.LAST_RUN_ID;
  if (!runId) return;
  const dir = await ensureRunDir(runId);
  const file = path.join(dir, `request.json`);
  try {
    await fs.writeFile(file, JSON.stringify(reqBody, null, 2), "utf-8");
    await fs.appendFile(path.join(dir, "log.txt"), `${new Date().toISOString()} [server] saved request\n`, "utf-8");
    return file;
  } catch (e) {
    console.error("runstore: failed to save request", e);
  }
}

export async function saveAgentFile(runId, filename, buffer) {
  if (!runId) return;
  const dir = await ensureRunDir(runId);
  const file = path.join(dir, filename);
  try {
    await fs.writeFile(file, buffer);
    const logline = `${new Date().toISOString()} [file] wrote ${file}\n`;
    await fs.appendFile(path.join(dir, "log.txt"), logline, "utf-8");
    return file;
  } catch (e) {
    console.error("runstore: failed to save file", filename, e);
  }
}
