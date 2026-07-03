import { Router } from "express";
import { z } from "zod";
import cronParser from "../utils/cronValidate.js";
import { prisma } from "../db.js";
import { requireAuth } from "../auth.js";
import { upsertRepeatable, removeRepeatable } from "../scheduler.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const where = { workflow: { userId: req.userId } };
  const schedules = await prisma.schedule.findMany({
    where,
    include: { workflow: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(schedules);
});

const scheduleBody = z.object({
  workflowId: z.string(),
  cron: z.string(),
  timezone: z.string().default("UTC"),
  enabled: z.boolean().default(true),
});

router.post("/", async (req, res) => {
  const parsed = scheduleBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });

  if (!cronParser.isValid(parsed.data.cron)) {
    return res.status(400).json({ error: "Invalid cron expression" });
  }

  const wf = await prisma.workflow.findFirst({
    where: { id: parsed.data.workflowId, userId: req.userId },
  });
  if (!wf) return res.status(404).json({ error: "Workflow not found" });

  const schedule = await prisma.schedule.create({ data: parsed.data });
  await upsertRepeatable(schedule);
  res.status(201).json(schedule);
});

router.patch("/:id", async (req, res) => {
  const existing = await prisma.schedule.findFirst({
    where: { id: req.params.id, workflow: { userId: req.userId } },
  });
  if (!existing) return res.status(404).json({ error: "Not found" });

  const partial = scheduleBody.partial().safeParse(req.body);
  if (!partial.success) return res.status(400).json({ error: partial.error.issues });

  const schedule = await prisma.schedule.update({
    where: { id: existing.id },
    data: partial.data,
  });

  if (schedule.enabled) {
    await upsertRepeatable(schedule);
  } else {
    await removeRepeatable(schedule);
  }
  res.json(schedule);
});

router.delete("/:id", async (req, res) => {
  const existing = await prisma.schedule.findFirst({
    where: { id: req.params.id, workflow: { userId: req.userId } },
  });
  if (!existing) return res.status(404).json({ error: "Not found" });

  await removeRepeatable(existing);
  await prisma.schedule.delete({ where: { id: existing.id } });
  res.status(204).end();
});

export default router;
