import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth } from "../auth.js";
import { validateSteps, STEP_CATALOG } from "../engine/steps.js";
import { runQueue } from "../queue.js";

const router = Router();
router.use(requireAuth);

router.get("/catalog", (req, res) => res.json(STEP_CATALOG));

router.get("/", async (req, res) => {
  const workflows = await prisma.workflow.findMany({
    where: { userId: req.userId },
    orderBy: { updatedAt: "desc" },
  });
  res.json(workflows);
});

router.get("/:id", async (req, res) => {
  const wf = await prisma.workflow.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!wf) return res.status(404).json({ error: "Not found" });
  res.json(wf);
});

const workflowBody = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  steps: z.array(z.any()).default([]),
});

router.post("/", async (req, res) => {
  const parsed = workflowBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });

  try {
    validateSteps(parsed.data.steps);
  } catch (err) {
    return res.status(400).json({ error: "Invalid steps", details: err.errors });
  }

  const wf = await prisma.workflow.create({
    data: { ...parsed.data, userId: req.userId },
  });
  res.status(201).json(wf);
});

router.put("/:id", async (req, res) => {
  const parsed = workflowBody.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });

  if (parsed.data.steps) {
    try {
      validateSteps(parsed.data.steps);
    } catch (err) {
      return res.status(400).json({ error: "Invalid steps", details: err.errors });
    }
  }

  const existing = await prisma.workflow.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!existing) return res.status(404).json({ error: "Not found" });

  const wf = await prisma.workflow.update({
    where: { id: req.params.id },
    data: parsed.data,
  });
  res.json(wf);
});

router.delete("/:id", async (req, res) => {
  const existing = await prisma.workflow.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!existing) return res.status(404).json({ error: "Not found" });

  await prisma.run.deleteMany({ where: { workflowId: req.params.id } });
  await prisma.schedule.deleteMany({ where: { workflowId: req.params.id } });
  await prisma.workflow.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

// Trigger a manual run
router.post("/:id/run", async (req, res) => {
  const wf = await prisma.workflow.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!wf) return res.status(404).json({ error: "Not found" });

  const run = await prisma.run.create({
    data: { workflowId: wf.id, status: "queued", trigger: "manual" },
  });

  await runQueue.add("run", { runId: run.id, workflowId: wf.id }, { removeOnComplete: 100, removeOnFail: 100 });

  res.status(202).json(run);
});

export default router;
