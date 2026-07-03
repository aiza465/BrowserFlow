import { Router } from "express";
import path from "path";
import { prisma } from "../db.js";
import { requireAuth } from "../auth.js";

const router = Router();
router.use(requireAuth);

// List runs, optionally filtered by workflowId, scoped to the caller's workflows
router.get("/", async (req, res) => {
  const where = {
    workflow: { userId: req.userId },
    ...(req.query.workflowId ? { workflowId: req.query.workflowId } : {}),
  };
  const runs = await prisma.run.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { artifacts: true, workflow: { select: { name: true } } },
  });
  res.json(runs);
});

router.get("/:id", async (req, res) => {
  const run = await prisma.run.findFirst({
    where: { id: req.params.id, workflow: { userId: req.userId } },
    include: { artifacts: true },
  });
  if (!run) return res.status(404).json({ error: "Not found" });
  res.json(run);
});

router.get("/:id/artifacts/:artifactId/download", async (req, res) => {
  const artifact = await prisma.artifact.findFirst({
    where: {
      id: req.params.artifactId,
      runId: req.params.id,
      run: { workflow: { userId: req.userId } },
    },
  });
  if (!artifact) return res.status(404).json({ error: "Not found" });
  res.download(path.resolve(artifact.path), artifact.filename);
});

export default router;
