import { Queue } from "bullmq";
import IORedis from "ioredis";

export const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

export const QUEUE_NAME = "workflow-runs";

export const runQueue = new Queue(QUEUE_NAME, { connection });
