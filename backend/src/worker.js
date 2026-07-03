import "dotenv/config";
import path from "path";
import { Worker } from "bullmq";
import { chromium } from "playwright";
import { connection, QUEUE_NAME } from "./queue.js";
import { prisma } from "./db.js";
import { Executor } from "./engine/executor.js";
import { validateSteps } from "./engine/steps.js";

const STORAGE_DIR = path.resolve(process.env.STORAGE_DIR || "./storage");
const CONCURRENCY = Number(process.env.WORKER_CONCURRENCY || 2);

async function processJob(job) {
  const { workflowId } = job.data;
  let { runId } = job.data;

  // Manual runs already have a Run row (created by the API when enqueuing).
  // Scheduled runs don't — create one now so each firing gets its own record.
  if (!runId) {
    const run = await prisma.run.create({
      data: { workflowId, status: "queued", trigger: job.data.trigger || "schedule" },
    });
    runId = run.id;
  }

  const workflow = await prisma.workflow.findUnique({ where: { id: workflowId } });
  if (!workflow) {
    await prisma.run.update({
      where: { id: runId },
      data: { status: "failed", error: "Workflow not found", finishedAt: new Date() },
    });
    return;
  }

  const logs = [];
  const pushLog = (entry) => logs.push(entry);

  await prisma.run.update({
    where: { id: runId },
    data: { status: "running", startedAt: new Date() },
  });

  let browser;
  try {
    const steps = validateSteps(workflow.steps);

    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();

    const executor = new Executor({ page, runId, storageDir: STORAGE_DIR, onLog: pushLog });
    const { result, artifacts } = await executor.run(steps);

    // Persist artifacts as rows pointing at files already saved to STORAGE_DIR
    for (const a of artifacts) {
      await prisma.artifact.create({
        data: { runId, type: a.type, filename: a.filename, path: a.path },
      });
    }

    await prisma.run.update({
      where: { id: runId },
      data: { status: "success", finishedAt: new Date(), result, logs },
    });
  } catch (err) {
    await prisma.run.update({
      where: { id: runId },
      data: { status: "failed", finishedAt: new Date(), error: err.message, logs },
    });
    throw err; // let BullMQ mark the job failed too, for retry/backoff visibility
  } finally {
    if (browser) await browser.close();
  }
}

const worker = new Worker(QUEUE_NAME, processJob, {
  connection,
  concurrency: CONCURRENCY,
});

worker.on("completed", (job) => console.log(`[worker] job ${job.id} completed`));
worker.on("failed", (job, err) => console.error(`[worker] job ${job?.id} failed:`, err.message));

console.log(`[worker] listening on queue "${QUEUE_NAME}" with concurrency ${CONCURRENCY}`);
