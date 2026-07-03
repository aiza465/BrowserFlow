import { prisma } from "./db.js";
import { runQueue } from "./queue.js";

// We use the schedule's own id as the BullMQ repeatable job's jobId so we can
// reliably find & remove it later, and encode workflowId in the job data.

export async function upsertRepeatable(schedule) {
  await removeRepeatable(schedule); // clear any previous repeat config first
  if (!schedule.enabled) return;

  await runQueue.add(
    "run",
    { workflowId: schedule.workflowId, trigger: "schedule", scheduleId: schedule.id },
    {
      repeat: { pattern: schedule.cron, tz: schedule.timezone },
      jobId: `schedule:${schedule.id}`,
      removeOnComplete: 100,
      removeOnFail: 100,
    }
  );
}

export async function removeRepeatable(schedule) {
  const repeatableJobs = await runQueue.getRepeatableJobs();
  const match = repeatableJobs.find((j) => j.id === `schedule:${schedule.id}`);
  if (match) {
    await runQueue.removeRepeatableByKey(match.key);
  }
}

// Call once on server boot: re-register any enabled schedules from the DB in
// case BullMQ/Redis was wiped, or this is a fresh deploy.
export async function bootstrapSchedules() {
  const schedules = await prisma.schedule.findMany({ where: { enabled: true } });
  for (const schedule of schedules) {
    await upsertRepeatable(schedule);
  }
  console.log(`[scheduler] bootstrapped ${schedules.length} active schedule(s)`);
}
